import { eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"
import { createPortalUser } from "@/server/services/accounts"
import { submitApplication } from "@/server/services/applications"
import { completeUpload, requestUpload } from "@/server/services/documents"
import {
  listNotifications,
  markNotificationRead,
  notifyRecipient,
  updatePreference,
} from "@/server/services/notifications"
import {
  createOpportunity,
  expireOpportunities,
  reviewOpportunity,
  submitOpportunity,
} from "@/server/services/opportunities"
import { attachProfileDocument, updateProfile } from "@/server/services/profiles"
import {
  dismissRecommendation,
  listRecommendations,
} from "@/server/services/recommendations"
import {
  deliverDeadlineAlert,
  listSavedOpportunities,
  saveOpportunity,
  scanDeadlineAlerts,
  unsaveOpportunity,
} from "@/server/services/saved-jobs"
import { getObjectStore } from "@/server/files"
import { getMemoryTransport } from "@/server/email/memory"
import { processDueJobs } from "@/server/jobs/worker"
import { getDb } from "@/server/db/client"
import {
  accounts,
  categories,
  notificationJobs,
  notifications,
  opportunities,
  organisations,
} from "@/server/db/schema"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"

const seedCategories = async () => {
  const db = getDb()
  await db
    .insert(categories)
    .values({ kind: "opportunity", name: "Employment", slug: "employment" })
    .onConflictDoNothing()
}

const listingInput = (overrides: Record<string, unknown> = {}) => ({
  categorySlug: "employment",
  title: "Analyst",
  description: "Analyse work with Analysis skills",
  requirements: "Degree",
  qualifications: "BSc",
  location: "Abuja",
  applicationInstructions: "Apply in the portal",
  deadline: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString(),
  ...overrides,
})

const attachCv = async (account: Awaited<ReturnType<typeof createPortalUser>>) => {
  const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34])
  const grant = await requestUpload({
    ownerAccountId: account.id,
    actorUserId: account.userId,
    filename: "cv.pdf",
    contentType: "application/pdf",
    byteSize: pdf.byteLength,
    purpose: "cv",
  })
  await getObjectStore().put(`cv/${account.id}/${grant.documentId}/cv.pdf`, pdf, "application/pdf")
  await completeUpload({
    documentId: grant.documentId,
    actorAccountId: account.id,
    actorUserId: account.userId,
    canReadAny: false,
  })
  await attachProfileDocument({ account, documentId: grant.documentId, kind: "cv" })
}

const makeStudent = async (email: string) => {
  const account = await createPortalUser({
    email,
    password: PASSWORD,
    fullName: "Discover Student",
    role: "student",
  })
  await updateProfile(account, {
    phone: "08001112222",
    programme: "BSc Computing",
    department: "Computer Science",
    academicStatus: "current_student",
    level: "300",
    qualification: "BSc",
    matricNumber: email.slice(0, 8).toUpperCase(),
    skills: ["Analysis"],
    interests: ["Analyse"],
    careerObjectives: "Build useful systems.",
  })
  await attachCv(account)
  const { attachStudentPack } = await import("@/test/profile-pack")
  await attachStudentPack(account)
  return account
}

const makeEmployer = async (email: string) => {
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
      status: "approved",
    })
    .returning()
  await db.update(accounts).set({ organisationId: organisation.id }).where(eq(accounts.id, account.id))
  return { ...account, organisationId: organisation.id }
}

const publishListing = async (
  employer: Awaited<ReturnType<typeof makeEmployer>>,
  admin: Awaited<ReturnType<typeof createPortalUser>>,
  overrides: Record<string, unknown> = {},
) => {
  const draft = await createOpportunity(employer, listingInput(overrides))
  await submitOpportunity(employer, draft.id)
  await reviewOpportunity({ opportunityId: draft.id, decision: "approved", actor: admin })
  return draft
}

describe("P6 notifications, saved jobs, recommendations", () => {
  beforeEach(async () => {
    await resetKernelTables()
    await seedCategories()
    getMemoryTransport().sent.length = 0
  })

  it("FR-NTF-09 FR-NTF-10 FR-NTF-11 BR-25: history, read state, and one notice per event", async () => {
    const student = await makeStudent("hist-student@example.edu")
    await notifyRecipient({
      recipientAccountId: student.id,
      recipientEmail: student.email,
      eventType: "application.submitted",
      entityId: "app-1",
      title: "Application submitted",
      body: "Your application was submitted.",
      sendEmail: true,
    })
    await notifyRecipient({
      recipientAccountId: student.id,
      recipientEmail: student.email,
      eventType: "application.submitted",
      entityId: "app-1",
      title: "Application submitted",
      body: "Your application was submitted.",
      sendEmail: true,
    })
    const rows = await listNotifications(student.id)
    expect(rows).toHaveLength(1)
    await markNotificationRead(student.id, rows[0]!.id)
    const after = await listNotifications(student.id)
    expect(after[0]?.readAt).toBeTruthy()
    const processed = await processDueJobs()
    expect(processed).toBe(1)
    expect(getMemoryTransport().sent).toHaveLength(1)
  })

  it("FR-NTF-12: confidential copy is refused", async () => {
    const student = await makeStudent("safe-student@example.edu")
    await expect(
      notifyRecipient({
        recipientAccountId: student.id,
        recipientEmail: student.email,
        eventType: "kernel.test",
        entityId: student.id,
        title: "Reset",
        body: "Your password is secret",
        sendEmail: false,
      }),
    ).rejects.toThrow("confidential")
  })

  it("FR-NTF-15: non-essential mail can be turned off while required mail still sends", async () => {
    const student = await makeStudent("pref-student@example.edu")
    await updatePreference({
      accountId: student.id,
      eventCategory: "saved_job",
      emailEnabled: false,
      inAppEnabled: true,
    })
    await notifyRecipient({
      recipientAccountId: student.id,
      recipientEmail: student.email,
      eventType: "saved.deadline",
      entityId: "job-1:7d",
      title: "Deadline approaching",
      body: "A saved listing closes soon.",
      sendEmail: true,
    })
    await notifyRecipient({
      recipientAccountId: student.id,
      recipientEmail: student.email,
      eventType: "verification.approved",
      entityId: student.id,
      title: "Verification approved",
      body: "Your account verification was approved.",
      sendEmail: true,
    })
    await processDueJobs(10)
    const sent = getMemoryTransport().sent
    expect(sent).toHaveLength(1)
    expect(sent[0]?.subject).toContain("Verification approved")
  })

  it("FR-NTF-03 FR-NTF-05: application submit creates one applicant notice and one employer notice", async () => {
    const admin = await createPortalUser({
      email: "p6-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const employer = await makeEmployer("p6-emp@example.edu")
    const student = await makeStudent("p6-student@example.edu")
    const listing = await publishListing(employer, admin)
    await submitApplication({ account: student, opportunityId: listing.id, answers: [] })
    const db = getDb()
    const rows = await db.select().from(notifications)
    expect(
      rows.filter(
        (row) => row.recipientAccountId === student.id && row.eventType === "application.submitted",
      ),
    ).toHaveLength(1)
    expect(
      rows.filter(
        (row) => row.recipientAccountId === employer.id && row.eventType === "application.received",
      ),
    ).toHaveLength(1)
  })

  it("FR-SAV-01 FR-SAV-02: students can save, list, and unsave opportunities", async () => {
    const admin = await createPortalUser({
      email: "save-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const employer = await makeEmployer("save-emp@example.edu")
    const student = await makeStudent("save-student@example.edu")
    const listing = await publishListing(employer, admin)
    await saveOpportunity(student, listing.id)
    const saved = await listSavedOpportunities(student)
    expect(saved).toHaveLength(1)
    await unsaveOpportunity(student, listing.id)
    expect(await listSavedOpportunities(student)).toHaveLength(0)
  })

  it("FR-SAV-03 FR-SAV-04: deadline alerts fire once per window and stop after apply, unsave, or expiry", async () => {
    const admin = await createPortalUser({
      email: "alert-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const employer = await makeEmployer("alert-emp@example.edu")
    const student = await makeStudent("alert-student@example.edu")
    const listing = await publishListing(employer, admin, {
      deadline: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString(),
    })
    await saveOpportunity(student, listing.id)
    const db = getDb()
    await db
      .update(notificationJobs)
      .set({ nextRunAt: new Date(Date.now() - 1000) })
      .where(eq(notificationJobs.jobType, "deadline_alert"))
    await processDueJobs(10)
    const first = (await listNotifications(student.id)).filter(
      (row) => row.eventType === "saved.deadline",
    )
    expect(first.length).toBeGreaterThan(0)
    await scanDeadlineAlerts()
    const second = (await listNotifications(student.id)).filter(
      (row) => row.eventType === "saved.deadline",
    )
    expect(second).toHaveLength(first.length)

    const other = await makeStudent("alert-other@example.edu")
    await saveOpportunity(other, listing.id)
    await submitApplication({ account: other, opportunityId: listing.id, answers: [] })
    const applied = await deliverDeadlineAlert({
      accountId: other.id,
      opportunityId: listing.id,
      window: "7d",
    })
    expect(applied.sent).toBe(false)

    const unsaved = await makeStudent("alert-unsave@example.edu")
    await saveOpportunity(unsaved, listing.id)
    await unsaveOpportunity(unsaved, listing.id)
    expect(
      (
        await deliverDeadlineAlert({
          accountId: unsaved.id,
          opportunityId: listing.id,
          window: "7d",
        })
      ).sent,
    ).toBe(false)

    await db
      .update(opportunities)
      .set({ deadline: new Date(Date.now() - 1000) })
      .where(eq(opportunities.id, listing.id))
    await expireOpportunities()
    expect(
      (
        await deliverDeadlineAlert({
          accountId: student.id,
          opportunityId: listing.id,
          window: "48h",
        })
      ).sent,
    ).toBe(false)
  })

  it("FR-JRM-01 to FR-JRM-04: recommendations explain matches and exclude applied, expired, ineligible, and dismissed listings", async () => {
    const admin = await createPortalUser({
      email: "rec-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const employer = await makeEmployer("rec-emp@example.edu")
    const student = await makeStudent("rec-student@example.edu")
    const open = await publishListing(employer, admin, { title: "Open Analyst" })
    const ineligible = await publishListing(employer, admin, {
      title: "Business only",
      eligibility: { departments: ["Accounting"] },
    })
    const applied = await publishListing(employer, admin, { title: "Already applied" })
    const expired = await publishListing(employer, admin, { title: "Expired role" })
    await submitApplication({ account: student, opportunityId: applied.id, answers: [] })
    const db = getDb()
    await db
      .update(opportunities)
      .set({ deadline: new Date(Date.now() - 1000), status: "expired" })
      .where(eq(opportunities.id, expired.id))
    const rows = await listRecommendations(student)
    const ids = rows.map((row) => row.opportunityId)
    expect(ids).toContain(open.id)
    expect(ids).not.toContain(ineligible.id)
    expect(ids).not.toContain(applied.id)
    expect(ids).not.toContain(expired.id)
    expect(
      ((rows.find((row) => row.opportunityId === open.id)?.reasons as string[]) ?? []).length,
    ).toBeGreaterThan(0)
    await dismissRecommendation(student, open.id)
    const after = await listRecommendations(student)
    expect(after.map((row) => row.opportunityId)).not.toContain(open.id)
  })

  it("FR-NTF-14 FR-CUS-08: email templates use overlay sender and support address", async () => {
    const { genericNoticeEmail } = await import("@/server/email/templates")
    const { schoolConfig } = await import("@/school/school.config")
    const template = await genericNoticeEmail("Hello", "Body")
    expect(template.subject.startsWith(schoolConfig.email.senderName)).toBe(true)
    expect(template.text).toContain(schoolConfig.supportEmail)
  })

  it("Document 02 scenario 1 includes save, recommendation, apply, interview, and selected", async () => {
    const admin = await createPortalUser({
      email: "full-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const employer = await makeEmployer("full-emp@example.edu")
    const student = await makeStudent("full-student@example.edu")
    const listing = await publishListing(employer, admin, { title: "Scenario Analyst" })
    const recommended = await listRecommendations(student)
    expect(recommended.map((row) => row.opportunityId)).toContain(listing.id)
    await saveOpportunity(student, listing.id)
    expect(await listSavedOpportunities(student)).toHaveLength(1)
    const created = await submitApplication({
      account: student,
      opportunityId: listing.id,
      answers: [],
    })
    const { updateApplicationStatus, scheduleInterview } = await import(
      "@/server/services/recruitment"
    )
    await updateApplicationStatus({
      actor: employer,
      applicationId: created.id,
      status: "under_review",
    })
    await updateApplicationStatus({
      actor: employer,
      applicationId: created.id,
      status: "shortlisted",
    })
    await scheduleInterview({
      actor: employer,
      applicationId: created.id,
      scheduledAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      mode: "virtual",
      locationOrLink: "https://meet.example.edu/full",
      instructions: "Join on time",
    })
    const selected = await updateApplicationStatus({
      actor: employer,
      applicationId: created.id,
      status: "selected",
    })
    expect(selected.status).toBe("selected")
    const afterApply = await listRecommendations(student)
    expect(afterApply.map((row) => row.opportunityId)).not.toContain(listing.id)
  })
})
