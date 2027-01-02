import { and, desc, eq, ilike, or } from "drizzle-orm"
import { alias } from "drizzle-orm/pg-core"
import { getDb } from "@/server/db/client"
import {
  accounts,
  alumniProfiles,
  applications,
  bookings,
  cvs,
  directoryEntries,
  mentoringReports,
  mentoringRequests,
  notificationJobs,
  outcomeSurveys,
  readinessScores,
  siwesPlacements,
  studentProfiles,
} from "@/server/db/schema"
import { enqueueJob } from "@/server/jobs/queue"
import { changeAccountRole, getAccountById } from "@/server/services/accounts"
import { writeAudit } from "@/server/services/audit"
import { requireModule } from "@/server/services/configuration"
import { notifyRecipient } from "@/server/services/notifications"
import { ensureProfile, getOwnProfile, isProfileComplete } from "@/server/services/profiles"
import { getSetting } from "@/server/services/settings"
import type { PortalAccount } from "@/server/services/accounts"
import { isCentreAdmin } from "@/server/auth/roles"

export const convertStudentToAlumni = async (input: {
  actor: PortalAccount
  accountId: string
  graduationYear: number
  conversion?: "admin" | "verification"
}) => {
  if (input.conversion !== "verification" && !isCentreAdmin(input.actor.role)) {
    throw new Error("Account not found")
  }
  const current = await getAccountById(input.accountId)
  if (!current || current.role !== "student") throw new Error("Account not found")
  if (current.status !== "active") throw new Error("Only verified students can be converted")
  const db = getDb()
  const [studentProfile] = await db
    .select()
    .from(studentProfiles)
    .where(eq(studentProfiles.accountId, current.id))
  await changeAccountRole({
    accountId: current.id,
    role: "alumni",
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
  })
  await db
    .update(accounts)
    .set({ graduationYear: input.graduationYear, level: null, updatedAt: new Date() })
    .where(eq(accounts.id, current.id))
  const converted = await getAccountById(current.id)
  if (!converted) throw new Error("Account not found")
  await ensureProfile(converted)
  if (studentProfile) {
    await db
      .update(alumniProfiles)
      .set({
        phone: studentProfile.phone,
        address: studentProfile.address,
        programme: studentProfile.programme,
        department: studentProfile.department,
        graduationYear: input.graduationYear,
        qualification: studentProfile.qualification,
        matricNumber: studentProfile.matricNumber,
        cgpa: studentProfile.cgpa,
        skills: studentProfile.skills,
        interests: studentProfile.interests,
        careerObjectives: studentProfile.careerObjectives,
        biography: studentProfile.biography,
        cvDocumentId: studentProfile.cvDocumentId,
        updatedAt: new Date(),
      })
      .where(eq(alumniProfiles.accountId, current.id))
  }
  await notifyRecipient({
    recipientAccountId: converted.id,
    recipientEmail: converted.email,
    eventType: "registration.received",
    entityId: `${converted.id}:converted`,
    title: "Account converted to alumni",
    body: "Your account is now an alumni account.",
    href: "/alumni",
    sendEmail: true,
  })
  await openOutcomeSurveysForAlumni(converted, input.graduationYear)
  return converted
}

export const updateDirectoryPreference = async (input: {
  account: PortalAccount
  optedIn: boolean
  visibleFields?: string[]
  allowContact?: boolean
  mentoringAvailable?: boolean
  sector?: string
}) => {
  await requireModule("alumni")
  if (input.account.role !== "alumni") throw new Error("Only alumni can join the directory")
  if (input.account.status !== "active") throw new Error("Account verification is required")
  const db = getDb()
  await db
    .insert(directoryEntries)
    .values({
      accountId: input.account.id,
      optedIn: input.optedIn,
      visibleFields: input.visibleFields ?? ["fullName", "graduationYear", "department"],
      allowContact: Boolean(input.allowContact),
      mentoringAvailable: Boolean(input.mentoringAvailable),
      sector: input.sector ?? null,
    })
    .onConflictDoUpdate({
      target: directoryEntries.accountId,
      set: {
        optedIn: input.optedIn,
        visibleFields: input.visibleFields ?? ["fullName", "graduationYear", "department"],
        allowContact: Boolean(input.allowContact),
        mentoringAvailable: Boolean(input.mentoringAvailable),
        sector: input.sector ?? null,
        updatedAt: new Date(),
      },
    })
  return { ok: true }
}

export const searchDirectory = async (input: {
  viewer: PortalAccount
  query?: string
  department?: string
  graduationYear?: number
}) => {
  await requireModule("alumni")
  if (input.viewer.role !== "student" && input.viewer.role !== "alumni" && !isCentreAdmin(input.viewer.role)) {
    throw new Error("Directory not found")
  }
  const db = getDb()
  const rows = await db
    .select({
      accountId: directoryEntries.accountId,
      visibleFields: directoryEntries.visibleFields,
      allowContact: directoryEntries.allowContact,
      mentoringAvailable: directoryEntries.mentoringAvailable,
      sector: directoryEntries.sector,
      optedIn: directoryEntries.optedIn,
      hiddenByStaff: directoryEntries.hiddenByStaff,
      fullName: accounts.fullName,
      email: accounts.email,
      status: accounts.status,
      phone: accounts.phone,
      department: alumniProfiles.department,
      graduationYear: alumniProfiles.graduationYear,
      employmentStatus: alumniProfiles.employmentStatus,
    })
    .from(directoryEntries)
    .innerJoin(accounts, eq(accounts.id, directoryEntries.accountId))
    .innerJoin(alumniProfiles, eq(alumniProfiles.accountId, directoryEntries.accountId))
  return rows
    .filter((row) => row.optedIn && !row.hiddenByStaff && row.status !== "retired")
    .filter((row) => {
      if (input.department && row.department !== input.department) return false
      if (input.graduationYear && row.graduationYear !== input.graduationYear) return false
      if (input.query && !row.fullName.toLowerCase().includes(input.query.toLowerCase())) return false
      return true
    })
    .map((row) => {
      const fields = (row.visibleFields as string[]) ?? []
      return {
        accountId: row.accountId,
        fullName: fields.includes("fullName") ? row.fullName : "Alumni",
        department: fields.includes("department") ? row.department : null,
        graduationYear: fields.includes("graduationYear") ? row.graduationYear : null,
        sector: fields.includes("sector") ? row.sector : null,
        mentoringAvailable: row.mentoringAvailable,
        contactEmail: row.allowContact ? row.email : null,
      }
    })
}

export const listDirectoryForStaff = async (actor: PortalAccount) => {
  await requireModule("alumni")
  if (!isCentreAdmin(actor.role)) throw new Error("Directory not found")
  const db = getDb()
  return db
    .select({
      accountId: directoryEntries.accountId,
      fullName: accounts.fullName,
      department: alumniProfiles.department,
      graduationYear: alumniProfiles.graduationYear,
      sector: directoryEntries.sector,
      hiddenByStaff: directoryEntries.hiddenByStaff,
      optedIn: directoryEntries.optedIn,
    })
    .from(directoryEntries)
    .innerJoin(accounts, eq(accounts.id, directoryEntries.accountId))
    .leftJoin(alumniProfiles, eq(alumniProfiles.accountId, directoryEntries.accountId))
    .orderBy(accounts.fullName)
}

export const listMentoringReports = async (
  actor: PortalAccount,
  input: { query?: string; status?: string } = {},
) => {
  await requireModule("alumni")
  if (!isCentreAdmin(actor.role)) throw new Error("Mentoring report not found")
  const db = getDb()
  const reported = alias(accounts, "reported_account")
  const term = input.query?.trim() ? `%${input.query.trim()}%` : null
  return db
    .select({
      id: mentoringReports.id,
      reason: mentoringReports.reason,
      status: mentoringReports.status,
      createdAt: mentoringReports.createdAt,
      reporterName: accounts.fullName,
      reporterEmail: accounts.email,
      directoryAccountId: mentoringReports.directoryAccountId,
      mentoringRequestId: mentoringReports.mentoringRequestId,
      reportedName: reported.fullName,
    })
    .from(mentoringReports)
    .innerJoin(accounts, eq(accounts.id, mentoringReports.reporterAccountId))
    .leftJoin(reported, eq(reported.id, mentoringReports.directoryAccountId))
    .where(
      and(
        input.status ? eq(mentoringReports.status, input.status) : undefined,
        term
          ? or(
              ilike(mentoringReports.reason, term),
              ilike(accounts.fullName, term),
              ilike(accounts.email, term),
              ilike(reported.fullName, term),
            )
          : undefined,
      ),
    )
    .orderBy(desc(mentoringReports.createdAt))
}

export const closeMentoringReport = async (input: {
  actor: PortalAccount
  reportId: string
  outcome: string
}) => {
  await requireModule("alumni")
  if (!isCentreAdmin(input.actor.role)) throw new Error("Mentoring report not found")
  const outcome = input.outcome.trim()
  if (outcome.length < 3) throw new Error("A reason is required")
  const db = getDb()
  const [report] = await db.select().from(mentoringReports).where(eq(mentoringReports.id, input.reportId))
  if (!report || report.status !== "open") throw new Error("Mentoring report not found")
  await db
    .update(mentoringReports)
    .set({ status: "closed", updatedAt: new Date() })
    .where(eq(mentoringReports.id, report.id))
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "mentoring.report_closed",
    entityType: "mentoring_report",
    entityId: report.id,
    newValue: { outcome },
  })
  return { id: report.id, status: "closed" }
}

export const listMentoringRequests = async (account: PortalAccount) => {
  await requireModule("alumni")
  const db = getDb()
  return db
    .select()
    .from(mentoringRequests)
    .where(
      account.role === "alumni"
        ? eq(mentoringRequests.mentorAccountId, account.id)
        : eq(mentoringRequests.requesterAccountId, account.id),
    )
}

export const listOwnOutcomeSurveys = async (account: PortalAccount) => {
  await requireModule("outcomes")
  if (account.role !== "alumni") throw new Error("Outcome survey not found")
  const db = getDb()
  const rows = await db.select().from(outcomeSurveys).where(eq(outcomeSurveys.accountId, account.id))
  const now = Date.now()
  return rows.map((row) => ({
    ...row,
    open: row.opensAt.getTime() <= now && row.closesAt.getTime() > now && !row.submittedAt,
  }))
}

export const requestMentoring = async (input: {
  account: PortalAccount
  mentorAccountId: string
  message: string
}) => {
  await requireModule("alumni")
  if (!(await getSetting("mentoringEnabled"))) throw new Error("Mentoring is turned off")
  if (input.account.role !== "student" && input.account.role !== "alumni") {
    throw new Error("Only students and alumni can request mentoring")
  }
  if (!input.message.trim()) throw new Error("A mentoring message is required")
  const db = getDb()
  const [mentor] = await db
    .select()
    .from(directoryEntries)
    .where(eq(directoryEntries.accountId, input.mentorAccountId))
  if (!mentor?.optedIn || !mentor.mentoringAvailable || mentor.hiddenByStaff) {
    throw new Error("This mentor is not available")
  }
  const [existing] = await db
    .select()
    .from(mentoringRequests)
    .where(
      and(
        eq(mentoringRequests.mentorAccountId, input.mentorAccountId),
        eq(mentoringRequests.requesterAccountId, input.account.id),
      ),
    )
  if (existing && (existing.status === "pending" || existing.status === "accepted")) {
    throw new Error("A mentoring request already exists for this mentor")
  }
  const [created] = await db
    .insert(mentoringRequests)
    .values({
      mentorAccountId: input.mentorAccountId,
      requesterAccountId: input.account.id,
      message: input.message.trim(),
      status: "pending",
    })
    .returning()
  return created
}

export const respondToMentoring = async (input: {
  account: PortalAccount
  requestId: string
  decision: "accepted" | "declined"
  scheduledAt?: string
}) => {
  await requireModule("alumni")
  const db = getDb()
  const [request] = await db
    .select()
    .from(mentoringRequests)
    .where(eq(mentoringRequests.id, input.requestId))
  if (!request || request.mentorAccountId !== input.account.id) {
    throw new Error("Mentoring request not found")
  }
  await db
    .update(mentoringRequests)
    .set({
      status: input.decision,
      scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : null,
      updatedAt: new Date(),
    })
    .where(eq(mentoringRequests.id, request.id))
  if (input.decision === "accepted" && input.scheduledAt) {
    const remindAt = new Date(new Date(input.scheduledAt).getTime() - 24 * 60 * 60 * 1000)
    await enqueueJob({
      jobType: "mentoring_reminder",
      idempotencyKey: `mentoring.reminder:${request.id}`,
      payload: { requestId: request.id },
    })
    await db
      .update(notificationJobs)
      .set({
        nextRunAt: remindAt.getTime() > Date.now() ? remindAt : new Date(),
        updatedAt: new Date(),
      })
      .where(eq(notificationJobs.idempotencyKey, `mentoring.reminder:${request.id}`))
  }
  const requester = await getAccountById(request.requesterAccountId)
  if (requester) {
    await notifyRecipient({
      recipientAccountId: requester.id,
      recipientEmail: requester.email,
      eventType: "counselling.approved",
      entityId: request.id,
      title: "Mentoring request updated",
      body: `Your mentoring request was ${input.decision}.`,
      href: "/directory",
      sendEmail: true,
    })
  }
  return { ok: true }
}

export const reportMentoringAbuse = async (input: {
  actor: PortalAccount
  reason: string
  mentoringRequestId?: string
  directoryAccountId?: string
}) => {
  await requireModule("alumni")
  if (input.actor.role !== "student" && input.actor.role !== "alumni") {
    throw new Error("Mentoring report not found")
  }
  if (!input.reason.trim()) throw new Error("A report reason is required")
  if (!input.directoryAccountId && !input.mentoringRequestId) {
    throw new Error("A mentoring report subject is required")
  }
  const db = getDb()
  const [created] = await db
    .insert(mentoringReports)
    .values({
      mentoringRequestId: input.mentoringRequestId ?? null,
      directoryAccountId: input.directoryAccountId ?? null,
      reporterAccountId: input.actor.id,
      reason: input.reason.trim(),
      status: "open",
    })
    .returning()
  return created
}

export const moderateDirectory = async (input: {
  actor: PortalAccount
  accountId: string
  hidden: boolean
}) => {
  if (!isCentreAdmin(input.actor.role)) throw new Error("Directory not found")
  const db = getDb()
  await db
    .update(directoryEntries)
    .set({ hiddenByStaff: input.hidden, updatedAt: new Date() })
    .where(eq(directoryEntries.accountId, input.accountId))
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "directory.moderated",
    entityType: "directory_entry",
    entityId: input.accountId,
    newValue: { hidden: input.hidden },
  })
  return { ok: true }
}

export const openOutcomeSurveysForAlumni = async (
  account: PortalAccount,
  graduationYear: number,
) => {
  await requireModule("outcomes")
  const windowDays = Number(await getSetting("outcomeSurveyWindowDays"))
  const db = getDb()
  for (const wave of ["6m", "12m"] as const) {
    const months = wave === "6m" ? 6 : 12
    const opensAt = new Date(Date.UTC(graduationYear, 6 + months, 1))
    const closesAt = new Date(opensAt.getTime() + windowDays * 24 * 60 * 60 * 1000)
    await db
      .insert(outcomeSurveys)
      .values({
        accountId: account.id,
        wave,
        opensAt,
        closesAt,
      })
      .onConflictDoNothing()
  }
}

export const openDueOutcomeSurveys = async () => {
  await requireModule("outcomes")
  const db = getDb()
  const alumni = await db.select().from(accounts).where(eq(accounts.role, "alumni"))
  let opened = 0
  for (const person of alumni) {
    if (!person.graduationYear) continue
    const portal = await getAccountById(person.id)
    if (!portal) continue
    await openOutcomeSurveysForAlumni(portal, person.graduationYear)
    const surveys = await db
      .select()
      .from(outcomeSurveys)
      .where(eq(outcomeSurveys.accountId, person.id))
    for (const survey of surveys) {
      if (survey.opensAt.getTime() <= Date.now() && survey.closesAt.getTime() > Date.now() && !survey.submittedAt) {
        await notifyRecipient({
          recipientAccountId: person.id,
          recipientEmail: person.email,
          eventType: "survey.outcome",
          entityId: survey.id,
          title: "Outcome survey open",
          body: "Please report your current destination.",
          href: "/outcomes",
          sendEmail: true,
        })
        opened += 1
      }
    }
  }
  return opened
}

export const submitOutcome = async (input: {
  account: PortalAccount
  wave: "6m" | "12m"
  destination: "employed" | "nysc" | "further_study" | "unemployed" | "other"
  organisationName?: string
}) => {
  await requireModule("outcomes")
  if (input.account.role !== "alumni") throw new Error("Outcome survey not found")
  const db = getDb()
  const [survey] = await db
    .select()
    .from(outcomeSurveys)
    .where(and(eq(outcomeSurveys.accountId, input.account.id), eq(outcomeSurveys.wave, input.wave)))
  if (!survey) throw new Error("Outcome survey not found")
  if (survey.opensAt.getTime() > Date.now() || survey.closesAt.getTime() <= Date.now()) {
    throw new Error("The outcome survey window is closed")
  }
  await db
    .update(outcomeSurveys)
    .set({
      destination: input.destination,
      organisationName: input.organisationName ?? null,
      submittedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(outcomeSurveys.id, survey.id))
  return { ok: true }
}

export const outcomeSummary = async (actor: PortalAccount) => {
  await requireModule("outcomes")
  if (!isCentreAdmin(actor.role)) throw new Error("Outcome survey not found")
  const db = getDb()
  const rows = await db
    .select({
      wave: outcomeSurveys.wave,
      destination: outcomeSurveys.destination,
      department: alumniProfiles.department,
      graduationYear: alumniProfiles.graduationYear,
      submittedAt: outcomeSurveys.submittedAt,
    })
    .from(outcomeSurveys)
    .innerJoin(alumniProfiles, eq(alumniProfiles.accountId, outcomeSurveys.accountId))
  const submitted = rows.filter((row) => row.submittedAt)
  return {
    invited: rows.length,
    submitted: submitted.length,
    responseRate: rows.length ? Math.round((submitted.length / rows.length) * 100) : 0,
    rows: submitted,
  }
}

export const calculateReadiness = async (account: PortalAccount) => {
  await requireModule("readiness")
  if (account.role !== "student") throw new Error("Readiness score not found")
  const profileComplete = await isProfileComplete(account)
  const profile = await getOwnProfile(account)
  const db = getDb()
  const cvRows = await db.select().from(cvs).where(eq(cvs.accountId, account.id))
  const siwesRows = await db
    .select()
    .from(siwesPlacements)
    .where(eq(siwesPlacements.studentAccountId, account.id))
  const bookingRows = await db
    .select()
    .from(bookings)
    .where(eq(bookings.requesterAccountId, account.id))
  const applicationRows = await db
    .select()
    .from(applications)
    .where(eq(applications.applicantAccountId, account.id))
  const components = {
    profile: profileComplete ? 100 : profile.completeness,
    cv: profile.cvDocumentId || cvRows.length ? 100 : 0,
    siwes: siwesRows.some((row) => row.status === "completed")
      ? 100
      : siwesRows.length
        ? 50
        : 0,
    engagement: bookingRows.length ? 100 : 0,
    applications: applicationRows.length ? 100 : 0,
  }
  const values = Object.values(components)
  const score = Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)
  const missing: string[] = []
  if (!profileComplete) missing.push("Complete your profile")
  if (!profile.cvDocumentId && cvRows.length === 0) missing.push("Add a CV")
  if (siwesRows.length === 0) missing.push("Start industrial training")
  if (bookingRows.length === 0) missing.push("Book a counselling session")
  if (applicationRows.length === 0) missing.push("Apply for an opportunity")
  await db
    .insert(readinessScores)
    .values({
      accountId: account.id,
      score,
      components,
      missingActions: missing,
    })
    .onConflictDoUpdate({
      target: readinessScores.accountId,
      set: {
        score,
        components,
        missingActions: missing,
        updatedAt: new Date(),
      },
    })
  return { score, components, missingActions: missing, rules: "Equal weights across profile, CV, SIWES, engagement, and applications." }
}

export const getOwnReadiness = async (account: PortalAccount) => {
  if (account.role !== "student") throw new Error("Readiness score not found")
  return calculateReadiness(account)
}

export const readinessRollup = async (actor: PortalAccount) => {
  await requireModule("readiness")
  if (!isCentreAdmin(actor.role)) throw new Error("Readiness score not found")
  const db = getDb()
  const students = await db.select().from(accounts).where(eq(accounts.role, "student"))
  const byDepartment: Record<string, { total: number; count: number }> = {}
  let schoolTotal = 0
  let schoolCount = 0
  for (const student of students) {
    if (student.status === "retired") continue
    const portal = await getAccountById(student.id)
    if (!portal) continue
    const result = await calculateReadiness(portal)
    const department = student.department ?? "Unspecified"
    byDepartment[department] ??= { total: 0, count: 0 }
    byDepartment[department].total += result.score
    byDepartment[department].count += 1
    schoolTotal += result.score
    schoolCount += 1
  }
  return {
    schoolAverage: schoolCount ? Math.round(schoolTotal / schoolCount) : 0,
    departments: Object.entries(byDepartment).map(([department, value]) => ({
      department,
      average: Math.round(value.total / value.count),
      count: value.count,
    })),
    rules: "Equal weights across profile, CV, SIWES, engagement, and applications.",
  }
}

export const deliverMentoringReminder = async (requestId: string) => {
  const db = getDb()
  const [request] = await db
    .select()
    .from(mentoringRequests)
    .where(eq(mentoringRequests.id, requestId))
  if (!request || request.status !== "accepted") return { sent: false }
  for (const accountId of [request.mentorAccountId, request.requesterAccountId]) {
    const account = await getAccountById(accountId)
    if (!account) continue
    await notifyRecipient({
      recipientAccountId: account.id,
      recipientEmail: account.email,
      eventType: "counselling.reminder",
      entityId: `${request.id}:${account.id}`,
      title: "Mentoring reminder",
      body: "A confirmed mentoring session is coming up.",
      href: "/directory",
      sendEmail: true,
    })
  }
  return { sent: true }
}
