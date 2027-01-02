import { and, desc, eq, gt, inArray, isNull, ne, or } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import {
  accounts,
  applicationAnswers,
  applicationEvents,
  applications,
  deadlineExceptions,
  documents,
  interviews,
  opportunities,
  opportunityQuestions,
} from "@/server/db/schema"
import { writeAudit } from "@/server/services/audit"
import { isApprovedOrganisation } from "@/server/services/employers"
import { notifyAdministrators, notifyRecipient } from "@/server/services/notifications"
import { checkEligibility } from "@/server/services/opportunities"
import { getOwnProfile, isProfileComplete } from "@/server/services/profiles"
import { getSetting } from "@/server/services/settings"
import type { PortalAccount } from "@/server/services/accounts"
import { isCentreAdmin } from "@/server/auth/roles"

export const APPLICATION_STATUSES = [
  "submitted",
  "under_review",
  "shortlisted",
  "interview_scheduled",
  "rejected",
  "selected",
  "withdrawn",
] as const

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]

export type ApplicationAnswerInput = {
  questionId: string
  answerText?: string
  documentId?: string
}

export type ApplicationSnapshot = {
  profile: Awaited<ReturnType<typeof getOwnProfile>>
  documentIds: string[]
  capturedAt: string
}

const APPLICANT_ROLES = new Set(["student", "alumni"])

const loadListing = async (opportunityId: string) => {
  const db = getDb()
  const [listing] = await db.select().from(opportunities).where(eq(opportunities.id, opportunityId))
  if (!listing) throw new Error("Opportunity not found")
  return listing
}

const loadQuestions = async (opportunityId: string) => {
  const db = getDb()
  return db
    .select()
    .from(opportunityQuestions)
    .where(eq(opportunityQuestions.opportunityId, opportunityId))
}

const hasDeadlineException = async (opportunityId: string, applicantAccountId: string) => {
  const enabled = Boolean(await getSetting("deadlineExceptionEnabled"))
  if (!enabled) return false
  const db = getDb()
  const now = new Date()
  const [row] = await db
    .select()
    .from(deadlineExceptions)
    .where(
      and(
        eq(deadlineExceptions.opportunityId, opportunityId),
        gt(deadlineExceptions.expiresAt, now),
        or(
          eq(deadlineExceptions.applicantAccountId, applicantAccountId),
          isNull(deadlineExceptions.applicantAccountId),
        ),
      ),
    )
  return Boolean(row)
}

const assertApplicantCanApply = async (account: PortalAccount) => {
  if (!APPLICANT_ROLES.has(account.role)) {
    throw new Error("Only students and alumni can apply")
  }
  if (account.status !== "active") {
    throw new Error("Account verification is required before applying")
  }
}

const notifyEmployerOfApplication = async (listing: typeof opportunities.$inferSelect, applicationId: string) => {
  if (!listing.organisationId) {
    const db = getDb()
    const [creator] = await db.select().from(accounts).where(eq(accounts.id, listing.createdBy))
    if (!creator) return
    await notifyRecipient({
      recipientAccountId: creator.id,
      recipientEmail: creator.email,
      eventType: "application.received",
      entityId: applicationId,
      title: "New application received",
      body: `A new application was submitted for ${listing.title}.`,
      href: `/admin/applications`,
      sendEmail: true,
    })
    return
  }
  const db = getDb()
  const members = await db
    .select()
    .from(accounts)
    .where(eq(accounts.organisationId, listing.organisationId))
  for (const member of members) {
    if (member.role !== "employer") continue
    await notifyRecipient({
      recipientAccountId: member.id,
      recipientEmail: member.email,
      eventType: "application.received",
      entityId: applicationId,
      title: "New application received",
      body: `A new application was submitted for ${listing.title}.`,
      href: `/employer/opportunities/${listing.id}/applications`,
      sendEmail: true,
    })
  }
}

export const previewApplication = async (account: PortalAccount, opportunityId: string) => {
  await assertApplicantCanApply(account)
  const listing = await loadListing(opportunityId)
  const questions = await loadQuestions(opportunityId)
  const profile = await getOwnProfile(account)
  const eligibility = checkEligibility(listing.eligibility as Record<string, unknown>, profile)
  const profileRequired = Boolean(await getSetting("profileRequiredBeforeApply"))
  const complete = profileRequired ? await isProfileComplete(account) : true
  const db = getDb()
  const [existing] = await db
    .select()
    .from(applications)
    .where(
      and(
        eq(applications.opportunityId, opportunityId),
        eq(applications.applicantAccountId, account.id),
        ne(applications.status, "withdrawn"),
      ),
    )
  const deadlinePassed = listing.deadline.getTime() <= Date.now()
  const exception = deadlinePassed
    ? await hasDeadlineException(opportunityId, account.id)
    : false
  return {
    listing: {
      id: listing.id,
      title: listing.title,
      status: listing.status,
      deadline: listing.deadline,
      applicationInstructions: listing.applicationInstructions,
    },
    questions,
    profile,
    eligibility,
    gates: {
      verified: account.status === "active",
      profileComplete: complete,
      eligible: eligibility.eligible,
      listingOpen: listing.status === "approved",
      deadlineOpen: !deadlinePassed || exception,
      duplicate: Boolean(existing),
    },
    existingApplicationId: existing?.id ?? null,
  }
}

export const submitApplication = async (input: {
  account: PortalAccount
  opportunityId: string
  answers: ApplicationAnswerInput[]
}) => {
  await assertApplicantCanApply(input.account)
  const listing = await loadListing(input.opportunityId)
  if (listing.status !== "approved") {
    throw new Error("This listing is not open for applications")
  }
  const { assertSeasonAllowsApplication } = await import("@/server/services/seasons")
  await assertSeasonAllowsApplication(input.account, listing.id)
  const deadlinePassed = listing.deadline.getTime() <= Date.now()
  if (deadlinePassed) {
    const exception = await hasDeadlineException(listing.id, input.account.id)
    if (!exception) {
      throw new Error("The application deadline has passed")
    }
  }
  const profileRequired = Boolean(await getSetting("profileRequiredBeforeApply"))
  if (profileRequired && !(await isProfileComplete(input.account))) {
    throw new Error("Complete your profile before applying")
  }
  const profile = await getOwnProfile(input.account)
  const eligibility = checkEligibility(listing.eligibility as Record<string, unknown>, profile)
  if (!eligibility.eligible) {
    throw new Error(`You are ineligible: ${eligibility.reasons.join("; ")}`)
  }
  const db = getDb()
  const [existing] = await db
    .select()
    .from(applications)
    .where(
      and(
        eq(applications.opportunityId, listing.id),
        eq(applications.applicantAccountId, input.account.id),
        ne(applications.status, "withdrawn"),
      ),
    )
  if (existing) {
    throw new Error("You already have an active application for this listing")
  }

  const questions = await loadQuestions(listing.id)
  const answersByQuestion = new Map(input.answers.map((answer) => [answer.questionId, answer]))
  const documentIds = new Set<string>()
  if (profile.cvDocumentId) documentIds.add(profile.cvDocumentId)
  for (const document of profile.documents) documentIds.add(document.id)

  for (const question of questions) {
    const answer = answersByQuestion.get(question.id)
    if (question.required) {
      if (question.questionType === "file") {
        if (!answer?.documentId) {
          throw new Error("A required application file is missing")
        }
      } else if (!answer?.answerText?.trim()) {
        throw new Error("A required application answer is missing")
      }
    }
    if (answer?.documentId) {
      const [document] = await db.select().from(documents).where(eq(documents.id, answer.documentId))
      if (!document || document.ownerAccountId !== input.account.id || document.status !== "ready") {
        throw new Error("Application file is invalid")
      }
      documentIds.add(answer.documentId)
    }
  }

  const snapshot: ApplicationSnapshot = {
    profile,
    documentIds: [...documentIds],
    capturedAt: new Date().toISOString(),
  }

  const [created] = await db
    .insert(applications)
    .values({
      opportunityId: listing.id,
      applicantAccountId: input.account.id,
      status: "submitted",
      snapshot,
    })
    .returning()

  for (const question of questions) {
    const answer = answersByQuestion.get(question.id)
    if (!answer) continue
    await db.insert(applicationAnswers).values({
      applicationId: created.id,
      questionId: question.id,
      answerText: answer.answerText ?? null,
      documentId: answer.documentId ?? null,
    })
  }

  await db.insert(applicationEvents).values({
    applicationId: created.id,
    actorAccountId: input.account.id,
    fromStatus: null,
    toStatus: "submitted",
    note: "Application submitted",
    internal: false,
  })

  await writeAudit({
    actorAccountId: input.account.id,
    actorUserId: input.account.userId,
    action: "application.submitted",
    entityType: "application",
    entityId: created.id,
    newValue: { opportunityId: listing.id, status: "submitted" },
  })

  await notifyRecipient({
    recipientAccountId: input.account.id,
    recipientEmail: input.account.email,
    eventType: "application.submitted",
    entityId: created.id,
    title: "Application submitted",
    body: `Your application for ${listing.title} was submitted.`,
    href: `/applications/${created.id}`,
    sendEmail: true,
  })
  await notifyEmployerOfApplication(listing, created.id)
  await notifyAdministrators({
    eventType: "admin.submission",
    entityId: created.id,
    title: "Application submitted",
    body: `An application was submitted for ${listing.title}.`,
    href: "/admin/applications",
  })

  return created
}

export const listApplicationsForAccount = async (actor: PortalAccount, accountId: string) => {
  if (!isCentreAdmin(actor.role)) throw new Error("Application not found")
  const db = getDb()
  return db
    .select({
      id: applications.id,
      status: applications.status,
      submittedAt: applications.submittedAt,
      title: opportunities.title,
    })
    .from(applications)
    .innerJoin(opportunities, eq(opportunities.id, applications.opportunityId))
    .where(eq(applications.applicantAccountId, accountId))
    .orderBy(desc(applications.submittedAt))
}

export const listOwnApplications = async (account: PortalAccount) => {
  const db = getDb()
  return db
    .select({
      id: applications.id,
      status: applications.status,
      submittedAt: applications.submittedAt,
      opportunityId: applications.opportunityId,
      title: opportunities.title,
      deadline: opportunities.deadline,
    })
    .from(applications)
    .innerJoin(opportunities, eq(opportunities.id, applications.opportunityId))
    .where(eq(applications.applicantAccountId, account.id))
    .orderBy(desc(applications.submittedAt))
}

const canReadApplication = async (
  application: typeof applications.$inferSelect,
  viewer: PortalAccount,
) => {
  if (application.applicantAccountId === viewer.id) return true
  if (viewer.role === "casec_admin" || viewer.role === "system_admin") return true
  if (viewer.role !== "employer" || !viewer.organisationId) return false
  const listing = await loadListing(application.opportunityId)
  return listing.organisationId === viewer.organisationId && isApprovedOrganisation(viewer.organisationId)
}

export const getApplicationForViewer = async (applicationId: string, viewer: PortalAccount) => {
  const db = getDb()
  const [application] = await db.select().from(applications).where(eq(applications.id, applicationId))
  if (!application) throw new Error("Application not found")
  if (!(await canReadApplication(application, viewer))) {
    throw new Error("Application not found")
  }
  const listing = await loadListing(application.opportunityId)
  const answers = await db
    .select({
      id: applicationAnswers.id,
      questionId: applicationAnswers.questionId,
      answerText: applicationAnswers.answerText,
      documentId: applicationAnswers.documentId,
      prompt: opportunityQuestions.prompt,
      questionType: opportunityQuestions.questionType,
    })
    .from(applicationAnswers)
    .innerJoin(opportunityQuestions, eq(opportunityQuestions.id, applicationAnswers.questionId))
    .where(eq(applicationAnswers.applicationId, application.id))
  const events = await db
    .select()
    .from(applicationEvents)
    .where(eq(applicationEvents.applicationId, application.id))
    .orderBy(applicationEvents.createdAt)
  const interviewRows = await db
    .select()
    .from(interviews)
    .where(eq(interviews.applicationId, application.id))
    .orderBy(desc(interviews.scheduledAt))
  const isApplicant = viewer.id === application.applicantAccountId
  return {
    application: {
      ...application,
      internalNote: isApplicant ? null : application.internalNote,
      centreNote: isApplicant ? null : application.centreNote,
    },
    listing: {
      id: listing.id,
      title: listing.title,
      organisationId: listing.organisationId,
      centreOwned: listing.centreOwned,
      status: listing.status,
    },
    answers,
    events: events.filter((event) => (isApplicant ? !event.internal : true)),
    interviews: interviewRows,
  }
}

export const withdrawApplication = async (account: PortalAccount, applicationId: string) => {
  const allowed = Boolean(await getSetting("applicationWithdrawalAllowed"))
  if (!allowed) {
    throw new Error("Application withdrawal is not allowed")
  }
  const db = getDb()
  const [application] = await db.select().from(applications).where(eq(applications.id, applicationId))
  if (!application || application.applicantAccountId !== account.id) {
    throw new Error("Application not found")
  }
  if (application.status === "withdrawn") {
    throw new Error("This application is already withdrawn")
  }
  if (application.status === "selected" || application.status === "rejected") {
    throw new Error("Withdrawal is refused after a final decision")
  }
  await db
    .update(applications)
    .set({
      status: "withdrawn",
      withdrawnAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(applications.id, application.id))
  await db.insert(applicationEvents).values({
    applicationId: application.id,
    actorAccountId: account.id,
    fromStatus: application.status,
    toStatus: "withdrawn",
    note: "Applicant withdrew the application",
    internal: false,
  })
  await writeAudit({
    actorAccountId: account.id,
    actorUserId: account.userId,
    action: "application.withdrawn",
    entityType: "application",
    entityId: application.id,
    previousValue: { status: application.status },
    newValue: { status: "withdrawn" },
  })
  const listing = await loadListing(application.opportunityId)
  const members = listing.organisationId
    ? await db.select().from(accounts).where(eq(accounts.organisationId, listing.organisationId))
    : []
  for (const member of members) {
    if (member.role !== "employer") continue
    await notifyRecipient({
      recipientAccountId: member.id,
      recipientEmail: member.email,
      eventType: "application.withdrawn",
      entityId: application.id,
      title: "Application withdrawn",
      body: `An applicant withdrew from ${listing.title}.`,
      href: `/employer/opportunities/${listing.id}/applications`,
      sendEmail: true,
    })
  }
  return { ok: true }
}

export const grantDeadlineException = async (input: {
  actor: PortalAccount
  opportunityId: string
  applicantAccountId?: string
  applicantEmail?: string
  expiresAt: string
  reason: string
}) => {
  if (!isCentreAdmin(input.actor.role)) {
    throw new Error("Only centre administrators can grant deadline exceptions")
  }
  const enabled = Boolean(await getSetting("deadlineExceptionEnabled"))
  if (!enabled) {
    throw new Error("Deadline exceptions are turned off")
  }
  if (!input.reason.trim()) {
    throw new Error("A reason is required")
  }
  const expiresAt = new Date(input.expiresAt)
  if (Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() <= Date.now()) {
    throw new Error("Exception expiry is invalid")
  }
  await loadListing(input.opportunityId)
  const db = getDb()
  let applicantAccountId = input.applicantAccountId?.trim() || undefined
  const applicantEmail = input.applicantEmail?.trim().toLowerCase()
  if (applicantEmail) {
    const [applicant] = await db.select().from(accounts).where(eq(accounts.email, applicantEmail))
    if (!applicant || (applicant.role !== "student" && applicant.role !== "alumni")) {
      throw new Error("No student or graduate uses that email")
    }
    applicantAccountId = applicant.id
  }
  if (applicantAccountId) {
    const [applicant] = await db.select().from(accounts).where(eq(accounts.id, applicantAccountId))
    if (!applicant || (applicant.role !== "student" && applicant.role !== "alumni")) {
      throw new Error("No student or graduate uses that account")
    }
  }
  const [created] = await db
    .insert(deadlineExceptions)
    .values({
      opportunityId: input.opportunityId,
      applicantAccountId: applicantAccountId ?? null,
      grantedBy: input.actor.id,
      expiresAt,
      reason: input.reason.trim(),
    })
    .returning()
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "application.deadline_exception",
    entityType: "deadline_exception",
    entityId: created.id,
    newValue: {
      opportunityId: input.opportunityId,
      applicantAccountId: applicantAccountId ?? null,
    },
  })
  return created
}

export const listDeadlineExceptions = async (opportunityId: string) => {
  const db = getDb()
  const rows = await db
    .select({
      id: deadlineExceptions.id,
      applicantAccountId: deadlineExceptions.applicantAccountId,
      expiresAt: deadlineExceptions.expiresAt,
      reason: deadlineExceptions.reason,
      createdAt: deadlineExceptions.createdAt,
      applicantName: accounts.fullName,
      applicantEmail: accounts.email,
    })
    .from(deadlineExceptions)
    .leftJoin(accounts, eq(accounts.id, deadlineExceptions.applicantAccountId))
    .where(eq(deadlineExceptions.opportunityId, opportunityId))
    .orderBy(desc(deadlineExceptions.createdAt))
  return rows
}

export const listApplicationDocuments = async (documentIds: string[]) => {
  if (documentIds.length === 0) return []
  const db = getDb()
  const rows = await db
    .select({
      documentId: documents.id,
      kind: documents.purpose,
      filename: documents.originalFilename,
      status: documents.status,
    })
    .from(documents)
    .where(inArray(documents.id, documentIds))
  return rows
    .filter((row) => row.status === "ready")
    .map((row) => ({ documentId: row.documentId, kind: row.kind, filename: row.filename }))
}

export const canAccessApplicationDocument = async (
  documentId: string,
  viewer: PortalAccount,
): Promise<boolean> => {
  const db = getDb()
  const answerRows = await db
    .select({
      applicationId: applicationAnswers.applicationId,
    })
    .from(applicationAnswers)
    .where(eq(applicationAnswers.documentId, documentId))
  const applicationRows = await db.select().from(applications)
  const matching = applicationRows.filter((row) => {
    const snapshot = row.snapshot as ApplicationSnapshot
    return snapshot.documentIds?.includes(documentId)
  })
  const applicationIds = new Set([
    ...answerRows.map((row) => row.applicationId),
    ...matching.map((row) => row.id),
  ])
  for (const applicationId of applicationIds) {
    const application = applicationRows.find((row) => row.id === applicationId)
    if (!application) continue
    if (await canReadApplication(application, viewer)) return true
  }
  return false
}
