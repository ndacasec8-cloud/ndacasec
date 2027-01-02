import { eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"
import { GET as getApplication } from "@/app/api/applications/[id]/route"
import { GET as getEmployerInbox } from "@/app/api/employer/opportunities/[id]/applications/route"
import { GET as downloadFile } from "@/app/api/files/[id]/download/route"
import { createPortalUser } from "@/server/services/accounts"
import {
  getApplicationForViewer,
  grantDeadlineException,
  listApplicationDocuments,
  listDeadlineExceptions,
  submitApplication,
  withdrawApplication,
} from "@/server/services/applications"
import { completeUpload, requestDownload, requestUpload } from "@/server/services/documents"
import {
  attachOrganisationDocument,
  reviewEmployer,
  submitOrganisationForReview,
} from "@/server/services/employers"
import {
  createOpportunity,
  reviewOpportunity,
  submitOpportunity,
} from "@/server/services/opportunities"
import { attachProfileDocument, updateProfile } from "@/server/services/profiles"
import { attachStudentPack } from "@/test/profile-pack"
import {
  cancelInterview,
  exportOpportunityApplicationsCsv,
  listAdminApplications,
  listOpportunityApplications,
  pauseListingForOversight,
  recordCentreNote,
  rescheduleInterview,
  scheduleInterview,
  updateApplicationStatus,
} from "@/server/services/recruitment"
import { updateSetting } from "@/server/services/settings"
import { getObjectStore } from "@/server/files"
import { getDb } from "@/server/db/client"
import {
  accounts,
  applications,
  categories,
  notifications,
  opportunities,
  organisations,
} from "@/server/db/schema"
import { signInHeaders } from "@/test/auth-headers"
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
  description: "Analyse work",
  requirements: "Degree",
  qualifications: "BSc",
  location: "Abuja",
  applicationInstructions: "Apply in the portal",
  deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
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
  return grant.documentId
}

const makeStudent = async (email: string, complete = true) => {
  const account = await createPortalUser({
    email,
    password: PASSWORD,
    fullName: "Hire Student",
    role: "student",
  })
  if (!complete) return { account, cvDocumentId: null }
  await updateProfile(account, {
    phone: "08001112222",
    programme: "BSc Computing",
    department: "Computer Science",
    academicStatus: "current_student",
    level: "300",
    qualification: "BSc",
    matricNumber: email.slice(0, 8).toUpperCase(),
    skills: ["Analysis"],
    careerObjectives: "Build useful systems.",
  })
  const cvDocumentId = await attachCv(account)
  await attachStudentPack(account)
  return { account, cvDocumentId }
}

const makeEmployer = async (email: string, name = "Northwind") => {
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
      name,
      cacNumber: email,
      officialEmail: email,
      contactPerson: "Hire",
      status: "approved",
    })
    .returning()
  await db.update(accounts).set({ organisationId: organisation.id }).where(eq(accounts.id, account.id))
  return { account: { ...account, organisationId: organisation.id }, organisation }
}

const publishListing = async (
  employer: Awaited<ReturnType<typeof makeEmployer>>["account"],
  admin: Awaited<ReturnType<typeof createPortalUser>>,
  overrides: Record<string, unknown> = {},
) => {
  const draft = await createOpportunity(employer, listingInput(overrides))
  await submitOpportunity(employer, draft.id)
  await reviewOpportunity({ opportunityId: draft.id, decision: "approved", actor: admin })
  return draft
}

describe("P5 applications and recruitment", () => {
  beforeEach(async () => {
    await resetKernelTables()
    await seedCategories()
  })

  it("FR-APP-01 FR-APP-04 BR-06 BR-13: late applications are blocked unless an exception exists", async () => {
    const admin = await createPortalUser({
      email: "late-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const { account: employer } = await makeEmployer("late-emp@example.edu")
    const { account: student } = await makeStudent("late-student@example.edu")
    const listing = await publishListing(employer, admin)
    const db = getDb()
    await db
      .update(opportunities)
      .set({ deadline: new Date(Date.now() - 60_000) })
      .where(eq(opportunities.id, listing.id))
    await expect(
      submitApplication({ account: student, opportunityId: listing.id, answers: [] }),
    ).rejects.toThrow("deadline")
    await updateSetting({
      key: "deadlineExceptionEnabled",
      value: true,
      actorAccountId: admin.id,
      actorUserId: admin.userId,
    })
    await grantDeadlineException({
      actor: admin,
      opportunityId: listing.id,
      applicantAccountId: student.id,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      reason: "Documented outage",
    })
    const created = await submitApplication({
      account: student,
      opportunityId: listing.id,
      answers: [],
    })
    expect(created.status).toBe("submitted")
  })

  it("FR-APP-02 FR-APP-03: required answers and files are validated", async () => {
    const admin = await createPortalUser({
      email: "q-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const { account: employer } = await makeEmployer("q-emp@example.edu")
    const { account: student } = await makeStudent("q-student@example.edu")
    const listing = await publishListing(employer, admin, {
      questions: [{ prompt: "Why this role?", questionType: "long_text", required: true }],
    })
    await expect(
      submitApplication({ account: student, opportunityId: listing.id, answers: [] }),
    ).rejects.toThrow("required")
  })

  it("FR-APP-08: a second active application is refused", async () => {
    const admin = await createPortalUser({
      email: "dup-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const { account: employer } = await makeEmployer("dup-emp@example.edu")
    const { account: student } = await makeStudent("dup-student@example.edu")
    const listing = await publishListing(employer, admin)
    await submitApplication({ account: student, opportunityId: listing.id, answers: [] })
    await expect(
      submitApplication({ account: student, opportunityId: listing.id, answers: [] }),
    ).rejects.toThrow("active application")
  })

  it("FR-APP-16 FR-PRO-09: later profile edits do not rewrite the snapshot", async () => {
    const admin = await createPortalUser({
      email: "snap-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const { account: employer } = await makeEmployer("snap-emp@example.edu")
    const { account: student } = await makeStudent("snap-student@example.edu")
    const listing = await publishListing(employer, admin)
    const created = await submitApplication({
      account: student,
      opportunityId: listing.id,
      answers: [],
    })
    await updateProfile(student, { department: "Accounting" })
    const db = getDb()
    const [row] = await db.select().from(applications).where(eq(applications.id, created.id))
    const snapshot = row?.snapshot as { profile: { department: string } }
    expect(snapshot.profile.department).toBe("Computer Science")
  })

  it("FR-APP-07: withdrawal is recorded and refused after selection", async () => {
    const admin = await createPortalUser({
      email: "wd-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const { account: employer } = await makeEmployer("wd-emp@example.edu")
    const { account: student } = await makeStudent("wd-student@example.edu")
    const listing = await publishListing(employer, admin)
    const created = await submitApplication({
      account: student,
      opportunityId: listing.id,
      answers: [],
    })
    await withdrawApplication(student, created.id)
    const withdrawn = await getApplicationForViewer(created.id, student)
    expect(withdrawn.application.status).toBe("withdrawn")
    const second = await submitApplication({
      account: student,
      opportunityId: listing.id,
      answers: [],
    })
    await updateApplicationStatus({
      actor: employer,
      applicationId: second.id,
      status: "under_review",
    })
    await updateApplicationStatus({
      actor: employer,
      applicationId: second.id,
      status: "shortlisted",
    })
    await updateApplicationStatus({
      actor: employer,
      applicationId: second.id,
      status: "selected",
    })
    await expect(withdrawApplication(student, second.id)).rejects.toThrow("final decision")
  })

  it("FR-APP-14 FR-RBAC-06 BR-08: employer A cannot read employer B applications", async () => {
    const admin = await createPortalUser({
      email: "iso-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const employerA = await makeEmployer("iso-a@example.edu", "Alpha")
    const employerB = await makeEmployer("iso-b@example.edu", "Beta")
    const { account: student } = await makeStudent("iso-student@example.edu")
    const listing = await publishListing(employerA.account, admin)
    const created = await submitApplication({
      account: student,
      opportunityId: listing.id,
      answers: [],
    })
    await expect(getApplicationForViewer(created.id, employerB.account)).rejects.toThrow(
      "Application not found",
    )
    await expect(
      listOpportunityApplications({
        actor: employerB.account,
        opportunityId: listing.id,
      }),
    ).rejects.toThrow("Application not found")
    const headers = await signInHeaders("iso-b@example.edu", PASSWORD)
    const response = await getEmployerInbox(
      new Request(
        `http://localhost:3000/api/employer/opportunities/${listing.id}/applications`,
        { headers },
      ),
      { params: Promise.resolve({ id: listing.id }) },
    )
    expect(response.status).toBe(404)
    const detail = await getApplication(
      new Request(`http://localhost:3000/api/applications/${created.id}`, { headers }),
      { params: Promise.resolve({ id: created.id }) },
    )
    expect(detail.status).toBe(404)
  })

  it("FR-APP-15: applicants cannot see internal employer notes", async () => {
    const admin = await createPortalUser({
      email: "note-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const { account: employer } = await makeEmployer("note-emp@example.edu")
    const { account: student } = await makeStudent("note-student@example.edu")
    const listing = await publishListing(employer, admin)
    const created = await submitApplication({
      account: student,
      opportunityId: listing.id,
      answers: [],
    })
    await updateApplicationStatus({
      actor: employer,
      applicationId: created.id,
      status: "under_review",
      internalNote: "Strong CV",
      decisionReason: "Keep internal",
    })
    const applicantView = await getApplicationForViewer(created.id, student)
    expect(applicantView.application.internalNote).toBeNull()
    expect(applicantView.events.some((event) => event.internal)).toBe(false)
    const employerView = await getApplicationForViewer(created.id, employer)
    expect(employerView.application.internalNote).toBe("Strong CV")
  })

  it("FR-APP-06 FR-RBAC-05 BR-07: another student cannot read an application", async () => {
    const admin = await createPortalUser({
      email: "own-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const { account: employer } = await makeEmployer("own-emp@example.edu")
    const { account: student } = await makeStudent("own-student@example.edu")
    const { account: other } = await makeStudent("other-student@example.edu")
    const listing = await publishListing(employer, admin)
    const created = await submitApplication({
      account: student,
      opportunityId: listing.id,
      answers: [],
    })
    await expect(getApplicationForViewer(created.id, other)).rejects.toThrow("Application not found")
  })

  it("FR-APP-01: incomplete profiles and ineligible applicants are blocked", async () => {
    const admin = await createPortalUser({
      email: "gate-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const { account: employer } = await makeEmployer("gate-emp@example.edu")
    const { account: incomplete } = await makeStudent("incomplete@example.edu", false)
    const listing = await publishListing(employer, admin, {
      eligibility: { departments: ["Accounting"] },
    })
    await expect(
      submitApplication({ account: incomplete, opportunityId: listing.id, answers: [] }),
    ).rejects.toThrow("profile")
    const { account: student } = await makeStudent("ineligible@example.edu")
    await expect(
      submitApplication({ account: student, opportunityId: listing.id, answers: [] }),
    ).rejects.toThrow("ineligible")
  })

  it("FR-APP-01 BR-16: pending verification cannot apply", async () => {
    const admin = await createPortalUser({
      email: "pend-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const { account: employer } = await makeEmployer("pend-emp@example.edu")
    const pending = await createPortalUser({
      email: "pending-apply@example.edu",
      password: PASSWORD,
      fullName: "Pending",
      role: "student",
      status: "pending_verification",
    })
    const listing = await publishListing(employer, admin)
    await expect(
      submitApplication({ account: pending, opportunityId: listing.id, answers: [] }),
    ).rejects.toThrow("verification")
  })

  it("FR-REC-03 FR-REC-12: inbox filters and CSV export stay on the owning organisation", async () => {
    const admin = await createPortalUser({
      email: "csv-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const { account: employer } = await makeEmployer("csv-emp@example.edu")
    const { account: student } = await makeStudent("csv-student@example.edu")
    const listing = await publishListing(employer, admin)
    await submitApplication({ account: student, opportunityId: listing.id, answers: [] })
    const inbox = await listOpportunityApplications({
      actor: employer,
      opportunityId: listing.id,
      department: "Computer Science",
      sort: "department",
    })
    expect(inbox.total).toBe(1)
    const csv = await exportOpportunityApplicationsCsv(employer, listing.id)
    expect(csv).toContain("csv-student@example.edu")
    const other = await makeEmployer("csv-other@example.edu", "Other")
    await expect(exportOpportunityApplicationsCsv(other.account, listing.id)).rejects.toThrow(
      "Application not found",
    )
  })

  it("FR-REC-07 FR-REC-08 FR-REC-09 BR-21: interviews schedule, clash, reschedule, and cancel", async () => {
    const admin = await createPortalUser({
      email: "int-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const { account: employer } = await makeEmployer("int-emp@example.edu")
    const first = await makeStudent("int-one@example.edu")
    const second = await makeStudent("int-two@example.edu")
    const listing = await publishListing(employer, admin)
    const appOne = await submitApplication({
      account: first.account,
      opportunityId: listing.id,
      answers: [],
    })
    const appTwo = await submitApplication({
      account: second.account,
      opportunityId: listing.id,
      answers: [],
    })
    for (const application of [appOne, appTwo]) {
      await updateApplicationStatus({
        actor: employer,
        applicationId: application.id,
        status: "under_review",
      })
      await updateApplicationStatus({
        actor: employer,
        applicationId: application.id,
        status: "shortlisted",
      })
    }
    const when = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString()
    const interview = await scheduleInterview({
      actor: employer,
      applicationId: appOne.id,
      scheduledAt: when,
      mode: "virtual",
      locationOrLink: "https://meet.example.edu/room",
      instructions: "Join five minutes early",
    })
    await expect(
      scheduleInterview({
        actor: employer,
        applicationId: appTwo.id,
        scheduledAt: when,
        mode: "virtual",
        locationOrLink: "https://meet.example.edu/other",
        instructions: "Join five minutes early",
      }),
    ).rejects.toThrow("clash")
    const applicantView = await getApplicationForViewer(appOne.id, first.account)
    expect(applicantView.interviews[0]?.id).toBe(interview.id)
    await rescheduleInterview({
      actor: employer,
      interviewId: interview.id,
      scheduledAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    })
    await cancelInterview(employer, interview.id)
    const after = await getApplicationForViewer(appOne.id, first.account)
    expect(after.interviews[0]?.status).toBe("cancelled")
  })

  it("FR-APP-12 FR-REC-11 FR-SRC-08: CASEC monitors, pauses a listing, and records a centre note", async () => {
    const admin = await createPortalUser({
      email: "over-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const { account: employer } = await makeEmployer("over-emp@example.edu")
    const { account: student } = await makeStudent("over-student@example.edu")
    const listing = await publishListing(employer, admin)
    const created = await submitApplication({
      account: student,
      opportunityId: listing.id,
      answers: [],
    })
    const monitored = await listAdminApplications({ query: "Hire Student" })
    expect(monitored.total).toBe(1)
    await recordCentreNote({
      actor: admin,
      applicationId: created.id,
      note: "Watch this hire",
    })
    const staffView = await getApplicationForViewer(created.id, admin)
    expect(staffView.application.centreNote).toBe("Watch this hire")
    const applicantView = await getApplicationForViewer(created.id, student)
    expect(applicantView.application.centreNote).toBeNull()
    await pauseListingForOversight({ actor: admin, opportunityId: listing.id })
    const db = getDb()
    const [paused] = await db.select().from(opportunities).where(eq(opportunities.id, listing.id))
    expect(paused?.status).toBe("paused")
    const historical = await getApplicationForViewer(created.id, employer)
    expect(historical.application.id).toBe(created.id)
  })

  it("FR-DOC-05 FR-DOC-06: employers and admins can open submitted CVs; other employers cannot", async () => {
    const admin = await createPortalUser({
      email: "doc-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const owner = await makeEmployer("doc-emp@example.edu")
    const other = await makeEmployer("doc-other@example.edu", "Other")
    const { account: student, cvDocumentId } = await makeStudent("doc-student@example.edu")
    const listing = await publishListing(owner.account, admin)
    await submitApplication({ account: student, opportunityId: listing.id, answers: [] })
    const allowed = await requestDownload({
      documentId: cvDocumentId!,
      actorAccountId: owner.account.id,
      actorUserId: owner.account.userId,
      canReadAny: false,
      viewer: owner.account,
    })
    expect(allowed.filename).toBe("cv.pdf")
    await expect(
      requestDownload({
        documentId: cvDocumentId!,
        actorAccountId: other.account.id,
        actorUserId: other.account.userId,
        canReadAny: false,
        viewer: other.account,
      }),
    ).rejects.toThrow("Document not found")
    const adminDownload = await requestDownload({
      documentId: cvDocumentId!,
      actorAccountId: admin.id,
      actorUserId: admin.userId,
      canReadAny: true,
      viewer: admin,
    })
    expect(adminDownload.filename).toBe("cv.pdf")
    const headers = await signInHeaders("doc-other@example.edu", PASSWORD)
    const denied = await downloadFile(
      new Request(`http://localhost:3000/api/files/${cvDocumentId}/download`, { headers }),
      { params: Promise.resolve({ id: cvDocumentId! }) },
    )
    expect(denied.status).toBe(404)
  })

  it("FR-APP-05 FR-NTF-03 FR-NTF-05: submit writes one applicant notice and one employer notice", async () => {
    const admin = await createPortalUser({
      email: "ntf-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const { account: employer } = await makeEmployer("ntf-emp@example.edu")
    const { account: student } = await makeStudent("ntf-student@example.edu")
    const listing = await publishListing(employer, admin)
    const created = await submitApplication({
      account: student,
      opportunityId: listing.id,
      answers: [],
    })
    const db = getDb()
    const rows = await db.select().from(notifications)
    const applicantNotices = rows.filter(
      (row) => row.recipientAccountId === student.id && row.eventType === "application.submitted",
    )
    const employerNotices = rows.filter(
      (row) => row.recipientAccountId === employer.id && row.eventType === "application.received",
    )
    expect(applicantNotices).toHaveLength(1)
    expect(employerNotices).toHaveLength(1)
    expect(applicantNotices[0]?.href).toContain(created.id)
  })

  it("Document 02 scenario 1: student hire path through interview to selected", async () => {
    const admin = await createPortalUser({
      email: "s1-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const { account: employer } = await makeEmployer("s1-emp@example.edu")
    const { account: student } = await makeStudent("s1-student@example.edu")
    const listing = await publishListing(employer, admin)
    const created = await submitApplication({
      account: student,
      opportunityId: listing.id,
      answers: [],
    })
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
      mode: "in_person",
      locationOrLink: "CASEC interview room",
      instructions: "Bring identification",
    })
    const selected = await updateApplicationStatus({
      actor: employer,
      applicationId: created.id,
      status: "selected",
    })
    expect(selected.status).toBe("selected")
    const view = await getApplicationForViewer(created.id, student)
    expect(view.application.status).toBe("selected")
    expect(view.events.map((event) => event.toStatus)).toEqual([
      "submitted",
      "under_review",
      "shortlisted",
      "interview_scheduled",
      "selected",
    ])
  })

  it("Document 02 scenario 3: employer path from CAC pack through interview and selected", async () => {
    const admin = await createPortalUser({
      email: "s3-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const employerAccount = await createPortalUser({
      email: "s3-emp@example.edu",
      password: PASSWORD,
      fullName: "Scenario Employer",
      role: "employer",
    })
    const db = getDb()
    const [organisation] = await db
      .insert(organisations)
      .values({
        name: "Scenario Co",
        cacNumber: "RC-S3",
        officialEmail: employerAccount.email,
        contactPerson: "Hire",
        phone: "+2348031234567",
        industry: "ICT",
        address: "Abuja",
        status: "incomplete",
      })
      .returning()
    await db
      .update(accounts)
      .set({ organisationId: organisation.id })
      .where(eq(accounts.id, employerAccount.id))
    const employer = { ...employerAccount, organisationId: organisation.id }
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
    await submitOrganisationForReview(employer)
    await reviewEmployer({
      organisationId: organisation.id,
      decision: "approved",
      actor: admin,
    })
    const listing = await publishListing(employer, admin, { title: "Scenario Analyst" })
    const { account: student } = await makeStudent("s3-student@example.edu")
    const created = await submitApplication({
      account: student,
      opportunityId: listing.id,
      answers: [],
    })
    const inbox = await listOpportunityApplications({
      actor: employer,
      opportunityId: listing.id,
    })
    expect(inbox.total).toBe(1)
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
      scheduledAt: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString(),
      mode: "virtual",
      locationOrLink: "https://meet.example.edu/s3",
      instructions: "Prepare a short introduction",
    })
    const selected = await updateApplicationStatus({
      actor: employer,
      applicationId: created.id,
      status: "selected",
    })
    expect(selected.status).toBe("selected")
  })

  it("lists applications for one opportunity and lets a system administrator recruit a centre listing", async () => {
    const admin = await createPortalUser({
      email: "centre-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const system = await createPortalUser({
      email: "centre-system@example.edu",
      password: PASSWORD,
      fullName: "System",
      role: "system_admin",
    })
    const { account: student } = await makeStudent("centre-student@example.edu")
    const draft = await createOpportunity(
      admin,
      listingInput({ title: "Centre analyst" }),
      true,
    )
    const listing = await submitOpportunity(admin, draft.id)
    const created = await submitApplication({
      account: student,
      opportunityId: listing.id,
      answers: [],
    })
    const filtered = await listAdminApplications({ opportunityId: listing.id })
    expect(filtered.total).toBe(1)
    expect(filtered.rows[0]?.id).toBe(created.id)
    const updated = await updateApplicationStatus({
      actor: system,
      applicationId: created.id,
      status: "under_review",
    })
    expect(updated.status).toBe("under_review")
    const view = await getApplicationForViewer(created.id, admin)
    const files = await listApplicationDocuments(
      ((view.application.snapshot as { documentIds?: string[] }).documentIds ?? []),
    )
    expect(files.length).toBeGreaterThan(0)
  })

  it("grants a late-application exception to one applicant and lists it", async () => {
    const admin = await createPortalUser({
      email: "except-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const { account: employer } = await makeEmployer("except-emp@example.edu")
    const { account: student } = await makeStudent("except-student@example.edu")
    const listing = await publishListing(employer, admin)
    await updateSetting({
      key: "deadlineExceptionEnabled",
      value: true,
      actorAccountId: admin.id,
      actorUserId: admin.userId,
    })
    await grantDeadlineException({
      actor: admin,
      opportunityId: listing.id,
      applicantEmail: student.email,
      expiresAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      reason: "Missed the deadline while travelling",
    })
    const rows = await listDeadlineExceptions(listing.id)
    expect(rows).toHaveLength(1)
    expect(rows[0]?.applicantEmail).toBe(student.email)
  })
})
