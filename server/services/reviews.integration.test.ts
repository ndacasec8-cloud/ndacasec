import { eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"
import { PATCH as patchEmployer } from "@/app/api/admin/employers/[id]/route"
import { getDb } from "@/server/db/client"
import { accounts, applications, opportunities, organisations, verificationCases } from "@/server/db/schema"
import { createPortalUser, getAccountById, type PortalAccount } from "@/server/services/accounts"
import { getApplicationForViewer } from "@/server/services/applications"
import { reviewEmployer } from "@/server/services/employers"
import { listNotifications } from "@/server/services/notifications"
import { reviewOpportunity, searchAdminOpportunities } from "@/server/services/opportunities"
import { listOpportunityApplications } from "@/server/services/recruitment"
import { getVerificationForReview, reviewCase, searchVerificationCases } from "@/server/services/verification"
import { signInHeaders } from "@/test/auth-headers"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"
const REASON = "The CAC certificate is not readable"

const person = (name: string, role: PortalAccount["role"], status: PortalAccount["status"] = "active") =>
  createPortalUser({ email: `${name}@example.edu`, password: PASSWORD, fullName: name, role, status })

const makeEmployer = async (status: string) => {
  const [organisation] = await getDb()
    .insert(organisations)
    .values({ name: "Acme", officialEmail: "jobs@acme.example", status })
    .returning()
  const account = await person("recruiter", "employer")
  await getDb().update(accounts).set({ organisationId: organisation.id }).where(eq(accounts.id, account.id))
  return { organisation, employer: { ...account, organisationId: organisation.id } }
}

const makeListing = async (employer: PortalAccount, status: string, deadline = new Date(Date.now() + 86_400_000)) => {
  const [listing] = await getDb()
    .insert(opportunities)
    .values({
      organisationId: employer.organisationId,
      createdBy: employer.id,
      categorySlug: "internship",
      title: "Data intern",
      description: "d",
      requirements: "r",
      qualifications: "q",
      location: "Kaduna",
      applicationInstructions: "a",
      deadline,
      status,
    })
    .returning()
  return listing
}

const organisationStatus = async (id: string) =>
  (await getDb().select().from(organisations).where(eq(organisations.id, id)))[0]?.status

describe("review decisions", () => {
  let admin: PortalAccount

  beforeEach(async () => {
    await resetKernelTables()
    admin = await person("centre", "casec_admin")
  })

  it("FR-EMP-06: every adverse employer decision needs a reason, which reaches the employer each time", async () => {
    const { organisation, employer } = await makeEmployer("pending_review")
    const headers = await signInHeaders(admin.email, PASSWORD)
    const response = await patchEmployer(
      new Request(`http://localhost:3000/api/admin/employers/${organisation.id}`, {
        method: "PATCH",
        headers: { ...Object.fromEntries(headers), origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ decision: "rejected", reason: " " }),
      }),
      { params: Promise.resolve({ id: organisation.id }) },
    )
    expect(response.status).toBe(400)
    expect(await organisationStatus(organisation.id)).toBe("pending_review")

    for (const reason of [REASON, "The address is missing"]) {
      await getDb().update(organisations).set({ status: "pending_review" }).where(eq(organisations.id, organisation.id))
      await reviewEmployer({ organisationId: organisation.id, decision: "rejected", reason, actor: admin })
    }
    const bodies = (await listNotifications(employer.id)).map((notice) => notice.body)
    expect(bodies).toHaveLength(2)
    expect(bodies.some((body) => body.includes(REASON))).toBe(true)

    await getDb().update(organisations).set({ status: "approved" }).where(eq(organisations.id, organisation.id))
    for (const decision of ["suspended", "deactivated"] as const) {
      await expect(
        reviewEmployer({ organisationId: organisation.id, decision, actor: admin }),
      ).rejects.toThrow("reason is required")
    }
  })

  it("refuses a decision that does not fit the current status, and saves nothing for an unsendable reason", async () => {
    const { organisation } = await makeEmployer("incomplete")
    await expect(
      reviewEmployer({ organisationId: organisation.id, decision: "approved", actor: admin }),
    ).rejects.toThrow("status has changed")
    await getDb().update(organisations).set({ status: "approved" }).where(eq(organisations.id, organisation.id))
    await expect(
      reviewEmployer({
        organisationId: organisation.id,
        decision: "suspended",
        reason: "Asked a student for a password",
        actor: admin,
      }),
    ).rejects.toThrow("cannot mention passwords")
    expect(await organisationStatus(organisation.id)).toBe("approved")
  })

  it("FR-EMP-07: a suspended employer can no longer see applicants", async () => {
    const { organisation, employer } = await makeEmployer("approved")
    const listing = await makeListing(employer, "approved")
    const student = await person("student", "student")
    const [application] = await getDb()
      .insert(applications)
      .values({
        opportunityId: listing.id,
        applicantAccountId: student.id,
        status: "submitted",
        snapshot: { profile: {}, documentIds: [] },
      })
      .returning()
    const open = () => getApplicationForViewer(application.id, employer)
    const list = () => listOpportunityApplications({ actor: employer, opportunityId: listing.id })
    await expect(open()).resolves.toBeTruthy()
    await expect(list()).resolves.toMatchObject({ total: 1 })
    await reviewEmployer({ organisationId: organisation.id, decision: "suspended", reason: REASON, actor: admin })
    await expect(open()).rejects.toThrow("Application not found")
    await expect(list()).rejects.toThrow("Application not found")
    await expect(getApplicationForViewer(application.id, student)).resolves.toBeTruthy()
  })

  it("FR-OPP-16: pauses, restores and unpublishes an opportunity, and rejects with a reason", async () => {
    const { employer } = await makeEmployer("approved")
    const listing = await makeListing(employer, "pending_review")
    const decide = (decision: "approved" | "rejected" | "paused" | "closed", reason?: string) =>
      reviewOpportunity({ opportunityId: listing.id, decision, reason, actor: admin })
    await expect(decide("rejected")).rejects.toThrow("reason is required")
    for (const decision of ["approved", "paused", "approved", "paused", "closed"] as const) await decide(decision)
    await expect(decide("approved")).rejects.toThrow("status has changed")
    expect(await listNotifications(employer.id)).toHaveLength(5)

    const late = await makeListing(employer, "pending_review", new Date(Date.now() - 1000))
    await expect(
      reviewOpportunity({ opportunityId: late.id, decision: "approved", actor: admin }),
    ).rejects.toThrow("deadline has passed")
    expect((await searchAdminOpportunities({ query: "acme", status: "closed" })).rows.map((row) => row.id)).toEqual([listing.id])
  })

  it("verification shows who is waiting, sends the reason, and never restores a suspended account", async () => {
    const student = await person("waiting", "student", "pending_verification")
    await getDb().update(accounts).set({ matricNumber: "U1/22/001" }).where(eq(accounts.id, student.id))
    const [pending] = await getDb()
      .insert(verificationCases)
      .values({ accountId: student.id, kind: "student", status: "pending" })
      .returning()
    const decide = (decision: "approved" | "rejected", reason?: string) =>
      reviewCase({ caseId: pending.id, decision, reason, actor: admin })

    expect((await searchVerificationCases({ query: "u1/22", status: "pending" })).rows[0]).toMatchObject({
      fullName: "waiting",
      matricNumber: "U1/22/001",
    })
    await getDb().update(accounts).set({ status: "suspended" }).where(eq(accounts.id, student.id))
    expect((await getVerificationForReview(pending.id)).reviewable).toBe(false)
    await expect(decide("approved")).rejects.toThrow("no access")
    await getDb().update(accounts).set({ status: "pending_verification" }).where(eq(accounts.id, student.id))

    await expect(decide("rejected")).rejects.toThrow("reason is required")
    await decide("rejected", "Your student ID photo is blurred")
    const [notice] = await listNotifications(student.id)
    expect(notice?.body).toContain("Your student ID photo is blurred")
    await decide("approved")
    expect((await getAccountById(student.id))?.status).toBe("active")
  })
})
