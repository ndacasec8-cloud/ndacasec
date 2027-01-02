import { eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"
import { GET as getReadiness } from "@/app/api/readiness/route"
import { createPortalUser } from "@/server/services/accounts"
import { submitApplication } from "@/server/services/applications"
import {
  convertStudentToAlumni,
  getOwnReadiness,
  openOutcomeSurveysForAlumni,
  readinessRollup,
  requestMentoring,
  respondToMentoring,
  searchDirectory,
  submitOutcome,
  updateDirectoryPreference,
} from "@/server/services/alumni-campus"
import { completeUpload, requestDownload, requestUpload } from "@/server/services/documents"
import {
  createOpportunity,
  reviewOpportunity,
  submitOpportunity,
} from "@/server/services/opportunities"
import { attachProfileDocument, updateProfile } from "@/server/services/profiles"
import { attachStudentPack } from "@/test/profile-pack"
import {
  attachOpportunityToSeason,
  closeSeason,
  createSeason,
  getAdminSeason,
  listAdminSeasons,
  listOpenSeasons,
  listSeasonOpportunities,
  seasonReport,
} from "@/server/services/seasons"
import {
  addLogEntry,
  completePlacement,
  createSiwesRequest,
  getSiwesForViewer,
  recordMidpoint,
  reviewSiwesRequest,
  submitEvaluation,
  submitFinalReport,
  submitPlacementDetails,
} from "@/server/services/siwes"
import { getObjectStore } from "@/server/files"
import { getDb } from "@/server/db/client"
import { accounts, categories, organisations, outcomeSurveys } from "@/server/db/schema"
import { signInHeaders } from "@/test/auth-headers"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"

const uploadPdf = async (
  account: Awaited<ReturnType<typeof createPortalUser>>,
  purpose: string,
  filename: string,
) => {
  const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34])
  const grant = await requestUpload({
    ownerAccountId: account.id,
    actorUserId: account.userId,
    filename,
    contentType: "application/pdf",
    byteSize: pdf.byteLength,
    purpose,
  })
  await getObjectStore().put(
    `${purpose}/${account.id}/${grant.documentId}/${filename}`,
    pdf,
    "application/pdf",
  )
  await completeUpload({
    documentId: grant.documentId,
    actorAccountId: account.id,
    actorUserId: account.userId,
    canReadAny: false,
  })
  return grant.documentId
}

const makeStudent = async (email: string) => {
  const account = await createPortalUser({
    email,
    password: PASSWORD,
    fullName: "Campus Student",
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
    careerObjectives: "Build useful systems.",
  })
  const cvId = await uploadPdf(account, "cv", "cv.pdf")
  await attachProfileDocument({ account, documentId: cvId, kind: "cv" })
  await attachStudentPack(account)
  return account
}

describe("P8 campus processes", () => {
  beforeEach(async () => {
    await resetKernelTables()
    const db = getDb()
    await db
      .insert(categories)
      .values({ kind: "opportunity", name: "Employment", slug: "employment" })
      .onConflictDoNothing()
  })

  it("Document 02 scenario 5: SIWES request through evaluation and completion", async () => {
    const admin = await createPortalUser({
      email: "siwes-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const employer = await createPortalUser({
      email: "siwes-emp@example.edu",
      password: PASSWORD,
      fullName: "Evaluator",
      role: "employer",
    })
    const student = await makeStudent("siwes-student@example.edu")
    const formId = await uploadPdf(student, "siwes_form", "request.pdf")
    const placementDoc = await uploadPdf(student, "siwes_form", "placement.pdf")
    const reportDoc = await uploadPdf(student, "siwes_report", "report.pdf")
    const request = await createSiwesRequest({
      account: student,
      organisationName: "Host Co",
      sessionLabel: "2026",
      startsOn: "",
      endsOn: "",
      requestDocumentId: formId,
    })
    expect(request.startsOn).toBeNull()
    expect(request.endsOn).toBeNull()
    await reviewSiwesRequest({
      actor: admin,
      placementId: request.id,
      decision: "request_approved",
    })
    await submitPlacementDetails({
      account: student,
      placementId: request.id,
      organisationName: "Host Co",
      supervisorName: "Ada",
      startsOn: "2026-06-01",
      endsOn: "2026-12-01",
      evaluatorAccountId: employer.id,
      placementDocumentId: placementDoc,
    })
    await reviewSiwesRequest({
      actor: admin,
      placementId: request.id,
      decision: "request_approved",
    })
    await addLogEntry({
      account: student,
      placementId: request.id,
      entryDate: "2026-07-01",
      activity: "Shadowed the engineering team",
    })
    await recordMidpoint({
      actor: student,
      placementId: request.id,
      comment: "On track",
    })
    await recordMidpoint({
      actor: admin,
      placementId: request.id,
      comment: "Satisfactory",
    })
    await submitFinalReport({
      account: student,
      placementId: request.id,
      reportDocumentId: reportDoc,
    })
    await submitEvaluation({
      actor: employer,
      placementId: request.id,
      comments: "Good work",
      score: 80,
    })
    await completePlacement({
      actor: admin,
      placementId: request.id,
      status: "completed",
    })
    const view = await getSiwesForViewer(request.id, student)
    expect(view.placement.status).toBe("completed")
    expect(view.logs).toHaveLength(1)
    expect(view.student.fullName).toBeTruthy()
    expect(view.evaluation?.comments).toBe("Good work")
    const stranger = await makeStudent("siwes-other@example.edu")
    await expect(getSiwesForViewer(request.id, stranger)).rejects.toThrow("SIWES record not found")
    await expect(
      requestDownload({
        documentId: reportDoc,
        actorAccountId: stranger.id,
        actorUserId: stranger.userId,
        canReadAny: false,
        viewer: stranger,
      }),
    ).rejects.toThrow("Document not found")
  })

  it("FR-SIW-01 FR-ALU-05: alumni cannot start SIWES", async () => {
    const alumni = await createPortalUser({
      email: "siwes-alumni@example.edu",
      password: PASSWORD,
      fullName: "Alumni",
      role: "alumni",
    })
    await expect(
      createSiwesRequest({
        account: alumni,
        organisationName: "Host Co",
        requestDocumentId: "00000000-0000-4000-8000-000000000001",
      }),
    ).rejects.toThrow("current students")
  })

  it("FR-TRN-01 to FR-TRN-07: closed seasons block applications and reports remain", async () => {
    const admin = await createPortalUser({
      email: "season-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const employerAccount = await createPortalUser({
      email: "season-emp@example.edu",
      password: PASSWORD,
      fullName: "Employer",
      role: "employer",
    })
    const db = getDb()
    const [organisation] = await db
      .insert(organisations)
      .values({
        name: "Season Co",
        cacNumber: "RC-SEASON",
        officialEmail: employerAccount.email,
        contactPerson: "Hire",
        status: "approved",
      })
      .returning()
    await db
      .update(accounts)
      .set({ organisationId: organisation.id })
      .where(eq(accounts.id, employerAccount.id))
    const employer = { ...employerAccount, organisationId: organisation.id }
    const student = await makeStudent("season-student@example.edu")
    const season = await createSeason({
      actor: admin,
      name: "Graduate intake",
      startsAt: new Date(Date.now() - 86400000).toISOString(),
      endsAt: new Date(Date.now() + 14 * 86400000).toISOString(),
      eligibility: { departments: ["Computer Science"], roles: ["student"] },
      organisationIds: [organisation.id],
    })
    const listing = await createOpportunity(employer, {
      categorySlug: "employment",
      title: "Season Analyst",
      description: "Season role",
      requirements: "Degree",
      qualifications: "BSc",
      location: "Abuja",
      applicationInstructions: "Apply",
      deadline: new Date(Date.now() + 7 * 86400000).toISOString(),
    })
    await submitOpportunity(employer, listing.id)
    await reviewOpportunity({ opportunityId: listing.id, decision: "approved", actor: admin })
    await attachOpportunityToSeason({
      actor: admin,
      seasonId: season.id,
      opportunityId: listing.id,
    })
    const applied = await submitApplication({
      account: student,
      opportunityId: listing.id,
      answers: [],
    })
    expect(applied.status).toBe("submitted")
    const visible = await listSeasonOpportunities(season.id, student)
    expect(visible.map((row) => row.id)).toContain(listing.id)
    await expect(listSeasonOpportunities(season.id, employer)).rejects.toThrow("Season not found")
    await closeSeason(admin, season.id)
    await expect(listSeasonOpportunities(season.id, student)).rejects.toThrow("Season not found")
    const other = await makeStudent("season-other@example.edu")
    await expect(
      submitApplication({ account: other, opportunityId: listing.id, answers: [] }),
    ).rejects.toThrow("season is closed")
    const report = await seasonReport(admin, season.id)
    expect(report.applications).toBe(1)
    const adminRows = await listAdminSeasons(admin)
    expect(adminRows.find((row) => row.id === season.id)?.status).toBe("closed")
    await expect(listOpenSeasons(admin)).resolves.toEqual([])
    const detail = await getAdminSeason(admin, season.id)
    expect(detail.listings.map((row) => row.id)).toContain(listing.id)
    expect(detail.employers.map((row) => row.id)).toContain(organisation.id)
  })

  it("Document 02 scenario 6: convert, report outcome, opt in, accept mentoring", async () => {
    const admin = await createPortalUser({
      email: "alu-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const student = await makeStudent("alu-student@example.edu")
    const converted = await convertStudentToAlumni({
      actor: admin,
      accountId: student.id,
      graduationYear: 2025,
    })
    expect(converted.role).toBe("alumni")
    await expect(
      createSiwesRequest({
        account: converted,
        organisationName: "Host Co",
        requestDocumentId: "00000000-0000-4000-8000-000000000001",
      }),
    ).rejects.toThrow("current students")
    await openOutcomeSurveysForAlumni(converted, 2025)
    const db = getDb()
    await db
      .update(outcomeSurveys)
      .set({
        opensAt: new Date(Date.now() - 86400000),
        closesAt: new Date(Date.now() + 60 * 86400000),
      })
      .where(eq(outcomeSurveys.accountId, converted.id))
    await submitOutcome({
      account: converted,
      wave: "6m",
      destination: "employed",
      organisationName: "Host Co",
    })
    await updateDirectoryPreference({
      account: converted,
      optedIn: true,
      visibleFields: ["fullName", "department", "graduationYear"],
      mentoringAvailable: true,
      allowContact: false,
    })
    const directory = await searchDirectory({ viewer: converted })
    expect(directory.find((row) => row.accountId === converted.id)?.fullName).toBe("Campus Student")
    expect(directory.find((row) => row.accountId === converted.id)?.contactEmail).toBeNull()
    const requester = await makeStudent("alu-requester@example.edu")
    const mentoring = await requestMentoring({
      account: requester,
      mentorAccountId: converted.id,
      message: "Please mentor me",
    })
    await respondToMentoring({
      account: converted,
      requestId: mentoring.id,
      decision: "accepted",
      scheduledAt: new Date(Date.now() + 3 * 86400000).toISOString(),
    })
  })

  it("FR-DIR-09: directory hides opted-out and staff-hidden records", async () => {
    const admin = await createPortalUser({
      email: "dir-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const alumni = await createPortalUser({
      email: "dir-alumni@example.edu",
      password: PASSWORD,
      fullName: "Hidden Alumni",
      role: "alumni",
    })
    await updateProfile(alumni, {
      phone: "08001112222",
      programme: "BSc Computing",
      department: "Computer Science",
      graduationYear: 2024,
      qualification: "BSc",
      matricNumber: "ALU001",
      skills: ["Analysis"],
      careerObjectives: "Mentor others.",
    })
    const viewer = await makeStudent("dir-viewer@example.edu")
    expect(await searchDirectory({ viewer })).toHaveLength(0)
    await updateDirectoryPreference({
      account: alumni,
      optedIn: true,
      mentoringAvailable: false,
    })
    expect((await searchDirectory({ viewer })).length).toBe(1)
    const { moderateDirectory } = await import("@/server/services/alumni-campus")
    await moderateDirectory({ actor: admin, accountId: alumni.id, hidden: true })
    expect(await searchDirectory({ viewer })).toHaveLength(0)
  })

  it("FR-RDY-01 to FR-RDY-06 BR-20: employers cannot see readiness scores", async () => {
    const admin = await createPortalUser({
      email: "rdy-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const student = await makeStudent("rdy-student@example.edu")
    const own = await getOwnReadiness(student)
    expect(own.score).toBeGreaterThan(0)
    expect(own.rules).toContain("Equal weights")
    const rollup = await readinessRollup(admin)
    expect(rollup.schoolAverage).toBeGreaterThan(0)
    const employer = await createPortalUser({
      email: "rdy-emp@example.edu",
      password: PASSWORD,
      fullName: "Employer",
      role: "employer",
    })
    const headers = await signInHeaders(employer.email, PASSWORD)
    const response = await getReadiness(
      new Request("http://localhost:3000/api/readiness", { headers }),
    )
    expect(response.status).toBe(404)
  })
})
