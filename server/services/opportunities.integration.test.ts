import { eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"
import { GET as listPublic } from "@/app/api/opportunities/route"
import { GET as getPublic } from "@/app/api/opportunities/[id]/route"
import { createPortalUser } from "@/server/services/accounts"
import { completeUpload, requestUpload } from "@/server/services/documents"
import {
  attachOrganisationDocument,
  reviewEmployer,
  submitOrganisationForReview,
} from "@/server/services/employers"
import {
  createOpportunity,
  expireOpportunities,
  listActiveOpportunityCategories,
  listPublicOpportunities,
  manageCategories,
  reviewOpportunity,
  submitOpportunity,
} from "@/server/services/opportunities"
import { updateSetting } from "@/server/services/settings"
import { getObjectStore } from "@/server/files"
import { getDb } from "@/server/db/client"
import { organisations } from "@/server/db/schema"
import { resetKernelTables } from "@/test/helpers"
import { categories } from "@/server/db/schema"

const PASSWORD = "Campus#Portal9"

const seedCategories = async () => {
  const db = getDb()
  await db
    .insert(categories)
    .values({ kind: "opportunity", name: "Employment", slug: "employment" })
    .onConflictDoNothing()
}

const makeEmployer = async (email: string, approved: boolean) => {
  const account = await createPortalUser({
    email,
    password: PASSWORD,
    fullName: "Employer",
    role: "employer",
  })
  const db = getDb()
  const [organisation] = await db
    .insert(organisations)
    .values({
      name: "Northwind",
      cacNumber: email,
      officialEmail: email,
      contactPerson: "Hire",
      status: approved ? "approved" : "pending_review",
    })
    .returning()
  await db
    .update((await import("@/server/db/schema")).accounts)
    .set({ organisationId: organisation.id })
    .where(eq((await import("@/server/db/schema")).accounts.id, account.id))
  return { account: { ...account, organisationId: organisation.id }, organisation }
}

const listingInput = {
  categorySlug: "employment",
  title: "Analyst",
  description: "Analyse work",
  requirements: "Degree",
  qualifications: "BSc",
  location: "Abuja",
  applicationInstructions: "Apply in the portal",
  deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
}

describe("P4 employers and opportunities", () => {
  beforeEach(async () => {
    await resetKernelTables()
    await seedCategories()
  })

  it("FR-EMP-07 BR-04: unapproved employers cannot publish", async () => {
    const { account } = await makeEmployer("pending-emp@example.edu", false)
    await expect(createOpportunity(account, listingInput)).rejects.toThrow("approved employers")
  })

  it("FR-OPP-08: school-review listings stay hidden until approved", async () => {
    const admin = await createPortalUser({
      email: "opp-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const { account } = await makeEmployer("review-emp@example.edu", true)
    const draft = await createOpportunity(account, listingInput)
    const submitted = await submitOpportunity(account, draft.id)
    expect(submitted.status).toBe("pending_review")
    const hidden = await listPublicOpportunities({})
    expect(hidden.rows.find((row) => row.id === draft.id)).toBeUndefined()
    await reviewOpportunity({
      opportunityId: draft.id,
      decision: "approved",
      actor: admin,
    })
    const visible = await listPublicOpportunities({})
    expect(visible.rows.find((row) => row.id === draft.id)).toBeTruthy()
  })

  it("FR-OPP-09 BR-05: auto-approve stores the listing as approved and public", async () => {
    const admin = await createPortalUser({
      email: "mode-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "system_admin",
    })
    await updateSetting({
      key: "opportunityApprovalMode",
      value: "auto_approve",
      actorAccountId: admin.id,
      actorUserId: admin.userId,
    })
    const { account } = await makeEmployer("auto-emp@example.edu", true)
    const draft = await createOpportunity(account, listingInput)
    const submitted = await submitOpportunity(account, draft.id)
    expect(submitted.status).toBe("approved")
    const visible = await listPublicOpportunities({ query: "Analyst" })
    expect(visible.total).toBe(1)
  })

  it("FR-OPP-14 BR-13: expired listings leave the open list", async () => {
    const { account } = await makeEmployer("expire-emp@example.edu", true)
    const draft = await createOpportunity(account, listingInput)
    const db = getDb()
    const { opportunities } = await import("@/server/db/schema")
    await db
      .update(opportunities)
      .set({ status: "approved", deadline: new Date(Date.now() - 1000) })
      .where(eq(opportunities.id, draft.id))
    expect(await expireOpportunities()).toBe(1)
    const visible = await listPublicOpportunities({})
    expect(visible.rows.find((row) => row.id === draft.id)).toBeUndefined()
  })

  it("FR-OPP-17: centre listings publish immediately", async () => {
    const admin = await createPortalUser({
      email: "centre@example.edu",
      password: PASSWORD,
      fullName: "Centre",
      role: "casec_admin",
    })
    const draft = await createOpportunity(admin, listingInput, true)
    const submitted = await submitOpportunity(admin, draft.id)
    expect(submitted.status).toBe("approved")
  })

  it("FR-PUB-02 FR-PUB-07: public detail is refused for pending listings", async () => {
    const { account } = await makeEmployer("hidden-emp@example.edu", true)
    const draft = await createOpportunity(account, listingInput)
    await submitOpportunity(account, draft.id)
    const response = await getPublic(
      new Request(`http://localhost:3000/api/opportunities/${draft.id}`),
      { params: Promise.resolve({ id: draft.id }) },
    )
    expect(response.status).toBe(404)
    const list = await listPublic(new Request("http://localhost:3000/api/opportunities"))
    const body = (await list.json()) as { total: number }
    expect(body.total).toBe(0)
  })

  it("FR-EMP-04 FR-EMP-05 FR-EMP-06: CAC pack moves the organisation to review and approval", async () => {
    const admin = await createPortalUser({
      email: "reviewer@example.edu",
      password: PASSWORD,
      fullName: "Reviewer",
      role: "casec_admin",
    })
    const account = await createPortalUser({
      email: "pack@example.edu",
      password: PASSWORD,
      fullName: "Pack",
      role: "employer",
    })
    const db = getDb()
    const [organisation] = await db
      .insert(organisations)
      .values({
        name: "Pack Co",
        cacNumber: "RC999",
        officialEmail: account.email,
        contactPerson: "Pack",
        phone: "+2348031234567",
        industry: "ICT",
        address: "Abuja",
        status: "incomplete",
      })
      .returning()
    const { accounts } = await import("@/server/db/schema")
    await db.update(accounts).set({ organisationId: organisation.id }).where(eq(accounts.id, account.id))
    const employer = { ...account, organisationId: organisation.id }
    const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34])
    for (const kind of ["cac_certificate", "company_profile", "contact_identification"] as const) {
      const grant = await requestUpload({
        ownerAccountId: employer.id,
        actorUserId: employer.userId,
        filename: `${kind}.pdf`,
        contentType: "application/pdf",
        byteSize: pdf.byteLength,
        purpose: kind,
      })
      await getObjectStore().put(
        `${kind}/${employer.id}/${grant.documentId}/${kind}.pdf`,
        pdf,
        "application/pdf",
      )
      await completeUpload({
        documentId: grant.documentId,
        actorAccountId: employer.id,
        actorUserId: employer.userId,
        canReadAny: false,
      })
      await attachOrganisationDocument(employer, grant.documentId, kind)
    }
    const [attached] = await db
      .select()
      .from(organisations)
      .where(eq(organisations.id, organisation.id))
    expect(attached?.status).toBe("incomplete")
    await submitOrganisationForReview(employer)
    const [pending] = await db
      .select()
      .from(organisations)
      .where(eq(organisations.id, organisation.id))
    expect(pending?.status).toBe("pending_review")
    await expect(
      reviewEmployer({
        organisationId: organisation.id,
        decision: "rejected",
        actor: admin,
      }),
    ).rejects.toThrow("reason")
    await reviewEmployer({
      organisationId: organisation.id,
      decision: "approved",
      actor: admin,
    })
    const [approved] = await db
      .select()
      .from(organisations)
      .where(eq(organisations.id, organisation.id))
    expect(approved?.status).toBe("approved")
  })

  it("renames a category and retires it from the school list", async () => {
    const admin = await createPortalUser({
      email: "cat-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const created = await manageCategories.add("Campus internship", "campus-internship", admin)
    const renamed = await manageCategories.update({ id: created.id, name: "Student internship", actor: admin })
    expect(renamed.name).toBe("Student internship")
    await manageCategories.update({ id: created.id, active: false, actor: admin })
    const active = await listActiveOpportunityCategories()
    expect(active.find((row) => row.slug === "campus-internship")).toBeUndefined()
    const { account } = await makeEmployer("cat-emp@example.edu", true)
    await expect(createOpportunity(account, { ...listingInput, categorySlug: "campus-internship" })).rejects.toThrow(
      "Choose one of the six opportunity types",
    )
  })
})
