import { and, asc, desc, eq, ilike, or, sql } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import {
  accounts,
  applicationEvents,
  applications,
  interviews,
  opportunities,
  organisations,
} from "@/server/db/schema"
import { academicOf, loadAcademicRecords } from "@/server/services/academic"
import { writeAudit } from "@/server/services/audit"
import { isApprovedOrganisation } from "@/server/services/employers"
import { notifyRecipient } from "@/server/services/notifications"
import { reviewOpportunity } from "@/server/services/opportunities"
import type { PortalAccount } from "@/server/services/accounts"
import { isCentreAdmin } from "@/server/auth/roles"
import {
  APPLICATION_STATUSES,
  type ApplicationSnapshot,
  type ApplicationStatus,
} from "@/server/services/applications"

const EMPLOYER_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  submitted: ["under_review", "shortlisted", "rejected"],
  under_review: ["shortlisted", "rejected"],
  shortlisted: ["interview_scheduled", "rejected", "selected"],
  interview_scheduled: ["selected", "rejected", "shortlisted"],
  rejected: [],
  selected: [],
  withdrawn: [],
}

const loadListing = async (opportunityId: string) => {
  const db = getDb()
  const [listing] = await db.select().from(opportunities).where(eq(opportunities.id, opportunityId))
  if (!listing) throw new Error("Opportunity not found")
  return listing
}

const assertEmployerOwnsListing = async (account: PortalAccount, opportunityId: string) => {
  const listing = await loadListing(opportunityId)
  if (
    account.role !== "employer" ||
    listing.organisationId !== account.organisationId ||
    !(await isApprovedOrganisation(account.organisationId))
  ) {
    throw new Error("Application not found")
  }
  return listing
}

const assertCanRecruit = async (account: PortalAccount, opportunityId: string) => {
  const listing = await loadListing(opportunityId)
  if (isCentreAdmin(account.role) && listing.centreOwned) {
    return listing
  }
  return assertEmployerOwnsListing(account, opportunityId)
}

export const listOpportunityApplications = async (input: {
  actor: PortalAccount
  opportunityId: string
  status?: string
  faculty?: string
  department?: string
  level?: string
  graduationYear?: number
  query?: string
  sort?: "date" | "status" | "department"
  page?: number
  pageSize?: number
}) => {
  await assertEmployerOwnsListing(input.actor, input.opportunityId)
  const db = getDb()
  const page = Math.max(1, input.page ?? 1)
  const pageSize = Math.min(50, Math.max(1, input.pageSize ?? 20))
  const rows = await db
    .select({
      id: applications.id,
      opportunityId: applications.opportunityId,
      status: applications.status,
      submittedAt: applications.submittedAt,
      snapshot: applications.snapshot,
      applicantAccountId: applications.applicantAccountId,
      fullName: accounts.fullName,
      email: accounts.email,
    })
    .from(applications)
    .innerJoin(accounts, eq(accounts.id, applications.applicantAccountId))
    .where(eq(applications.opportunityId, input.opportunityId))
    .orderBy(desc(applications.submittedAt))

  const filtered = rows.filter((row) => {
    const snapshot = row.snapshot as ApplicationSnapshot
    if (input.status && row.status !== input.status) return false
    if (input.faculty && snapshot.profile.faculty !== input.faculty) return false
    if (input.department && snapshot.profile.department !== input.department) return false
    if (input.level && snapshot.profile.level !== input.level) return false
    if (input.graduationYear && snapshot.profile.graduationYear !== input.graduationYear) return false
    if (input.query) {
      const term = input.query.toLowerCase()
      if (
        !row.fullName.toLowerCase().includes(term) &&
        !row.email.toLowerCase().includes(term)
      ) {
        return false
      }
    }
    return true
  })

  filtered.sort((left, right) => {
    if (input.sort === "status") return left.status.localeCompare(right.status)
    if (input.sort === "department") {
      const leftDept = (left.snapshot as ApplicationSnapshot).profile.department ?? ""
      const rightDept = (right.snapshot as ApplicationSnapshot).profile.department ?? ""
      return leftDept.localeCompare(rightDept)
    }
    return right.submittedAt.getTime() - left.submittedAt.getTime()
  })

  const start = (page - 1) * pageSize
  return {
    rows: filtered.slice(start, start + pageSize).map((row) => ({
      id: row.id,
      status: row.status,
      submittedAt: row.submittedAt,
      applicantAccountId: row.applicantAccountId,
      fullName: row.fullName,
      email: row.email,
      faculty: (row.snapshot as ApplicationSnapshot).profile.faculty,
      department: (row.snapshot as ApplicationSnapshot).profile.department,
      programme: (row.snapshot as ApplicationSnapshot).profile.programme,
      level: (row.snapshot as ApplicationSnapshot).profile.level,
      graduationYear: (row.snapshot as ApplicationSnapshot).profile.graduationYear,
      academicStatus: (row.snapshot as ApplicationSnapshot).profile.academicStatus,
    })),
    total: filtered.length,
    page,
    pageSize,
  }
}

export const exportOpportunityApplicationsCsv = async (
  actor: PortalAccount,
  opportunityId: string,
) => {
  const listing = await assertEmployerOwnsListing(actor, opportunityId)
  const db = getDb()
  const rows = await db
    .select({
      id: applications.id,
      opportunityId: applications.opportunityId,
      status: applications.status,
      submittedAt: applications.submittedAt,
      snapshot: applications.snapshot,
      fullName: accounts.fullName,
      email: accounts.email,
    })
    .from(applications)
    .innerJoin(accounts, eq(accounts.id, applications.applicantAccountId))
    .where(eq(applications.opportunityId, opportunityId))
    .orderBy(desc(applications.submittedAt))
  const header = "application_id,full_name,email,faculty,department,programme,level,graduation_year,academic_status,status,submitted_at"
  const lines = rows.map((row) => {
    const profile = (row.snapshot as ApplicationSnapshot).profile
    return [
      row.id,
      csvCell(row.fullName),
      csvCell(row.email),
      csvCell(profile.faculty ?? ""),
      csvCell(profile.department ?? ""),
      csvCell(profile.programme ?? ""),
      csvCell(profile.level ?? ""),
      csvCell(profile.graduationYear == null ? "" : String(profile.graduationYear)),
      csvCell(profile.academicStatus ?? ""),
      row.status,
      row.submittedAt.toISOString(),
    ].join(",")
  })
  await writeAudit({
    actorAccountId: actor.id,
    actorUserId: actor.userId,
    action: "application.exported",
    entityType: "opportunity",
    entityId: listing.id,
    newValue: { count: rows.length },
  })
  return `${header}\n${lines.join("\n")}\n`
}

const csvCell = (value: string) => `"${value.replaceAll('"', '""')}"`

export const updateApplicationStatus = async (input: {
  actor: PortalAccount
  applicationId: string
  status: ApplicationStatus
  internalNote?: string
  decisionReason?: string
}) => {
  if (!APPLICATION_STATUSES.includes(input.status) || input.status === "withdrawn") {
    throw new Error("Application status is invalid")
  }
  const db = getDb()
  const [application] = await db
    .select()
    .from(applications)
    .where(eq(applications.id, input.applicationId))
  if (!application) throw new Error("Application not found")
  const listing = await assertCanRecruit(input.actor, application.opportunityId)
  const current = application.status as ApplicationStatus
  if (!EMPLOYER_TRANSITIONS[current].includes(input.status)) {
    throw new Error("This status change is not allowed")
  }
  await db
    .update(applications)
    .set({
      status: input.status,
      internalNote: input.internalNote ?? application.internalNote,
      updatedAt: new Date(),
    })
    .where(eq(applications.id, application.id))
  await db.insert(applicationEvents).values({
    applicationId: application.id,
    actorAccountId: input.actor.id,
    fromStatus: current,
    toStatus: input.status,
    note: input.decisionReason ?? `Status changed to ${input.status}`,
    internal: Boolean(input.decisionReason),
  })
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "application.status_changed",
    entityType: "application",
    entityId: application.id,
    previousValue: { status: current },
    newValue: { status: input.status },
  })
  const [applicant] = await db
    .select()
    .from(accounts)
    .where(eq(accounts.id, application.applicantAccountId))
  if (applicant) {
    await notifyRecipient({
      recipientAccountId: applicant.id,
      recipientEmail: applicant.email,
      eventType: "application.status",
      entityId: `${application.id}:${input.status}`,
      title: "Application status updated",
      body: `Your application for ${listing.title} is now ${input.status.replaceAll("_", " ")}.`,
      href: `/applications/${application.id}`,
      sendEmail: true,
    })
  }
  return { ...application, status: input.status }
}

const overlaps = (
  startA: Date,
  durationA: number,
  startB: Date,
  durationB: number,
) => {
  const endA = startA.getTime() + durationA * 60_000
  const endB = startB.getTime() + durationB * 60_000
  return startA.getTime() < endB && startB.getTime() < endA
}

const assertNoInterviewClash = async (input: {
  providerId: string
  scheduledAt: Date
  durationMinutes: number
  ignoreInterviewId?: string
}) => {
  const db = getDb()
  const existing = await db
    .select()
    .from(interviews)
    .where(and(eq(interviews.createdBy, input.providerId), sql`${interviews.status} <> 'cancelled'`))
  for (const row of existing) {
    if (input.ignoreInterviewId && row.id === input.ignoreInterviewId) continue
    if (overlaps(input.scheduledAt, input.durationMinutes, row.scheduledAt, row.durationMinutes)) {
      throw new Error("Interview time clash for this employer user")
    }
  }
}

export const scheduleInterview = async (input: {
  actor: PortalAccount
  applicationId: string
  scheduledAt: string
  mode: "in_person" | "virtual" | "phone"
  locationOrLink: string
  instructions: string
  durationMinutes?: number
}) => {
  const db = getDb()
  const [application] = await db
    .select()
    .from(applications)
    .where(eq(applications.id, input.applicationId))
  if (!application) throw new Error("Application not found")
  const listing = await assertCanRecruit(input.actor, application.opportunityId)
  if (application.status !== "shortlisted" && application.status !== "interview_scheduled") {
    throw new Error("Interviews can be scheduled only for shortlisted applicants")
  }
  const scheduledAt = new Date(input.scheduledAt)
  if (Number.isNaN(scheduledAt.getTime())) {
    throw new Error("Interview time is invalid")
  }
  if (!input.locationOrLink.trim() || !input.instructions.trim()) {
    throw new Error("Interview location and instructions are required")
  }
  const durationMinutes = input.durationMinutes ?? 60
  await assertNoInterviewClash({
    providerId: input.actor.id,
    scheduledAt,
    durationMinutes,
  })
  const [created] = await db
    .insert(interviews)
    .values({
      applicationId: application.id,
      scheduledAt,
      durationMinutes,
      mode: input.mode,
      locationOrLink: input.locationOrLink.trim(),
      instructions: input.instructions.trim(),
      status: "scheduled",
      createdBy: input.actor.id,
    })
    .returning()
  if (application.status !== "interview_scheduled") {
    await db
      .update(applications)
      .set({ status: "interview_scheduled", updatedAt: new Date() })
      .where(eq(applications.id, application.id))
    await db.insert(applicationEvents).values({
      applicationId: application.id,
      actorAccountId: input.actor.id,
      fromStatus: application.status,
      toStatus: "interview_scheduled",
      note: "Interview scheduled",
      internal: false,
    })
  }
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "interview.scheduled",
    entityType: "interview",
    entityId: created.id,
    newValue: { applicationId: application.id, scheduledAt: scheduledAt.toISOString() },
  })
  const [applicant] = await db
    .select()
    .from(accounts)
    .where(eq(accounts.id, application.applicantAccountId))
  if (applicant) {
    await notifyRecipient({
      recipientAccountId: applicant.id,
      recipientEmail: applicant.email,
      eventType: "interview.scheduled",
      entityId: created.id,
      title: "Interview scheduled",
      body: `An interview for ${listing.title} was scheduled.`,
      href: `/applications/${application.id}`,
      sendEmail: true,
    })
  }
  return created
}

export const rescheduleInterview = async (input: {
  actor: PortalAccount
  interviewId: string
  scheduledAt: string
  locationOrLink?: string
  instructions?: string
}) => {
  const db = getDb()
  const [interview] = await db.select().from(interviews).where(eq(interviews.id, input.interviewId))
  if (!interview || interview.status === "cancelled") throw new Error("Interview not found")
  const [application] = await db
    .select()
    .from(applications)
    .where(eq(applications.id, interview.applicationId))
  if (!application) throw new Error("Application not found")
  const listing = await assertCanRecruit(input.actor, application.opportunityId)
  const scheduledAt = new Date(input.scheduledAt)
  if (Number.isNaN(scheduledAt.getTime())) {
    throw new Error("Interview time is invalid")
  }
  await assertNoInterviewClash({
    providerId: interview.createdBy,
    scheduledAt,
    durationMinutes: interview.durationMinutes,
    ignoreInterviewId: interview.id,
  })
  await db
    .update(interviews)
    .set({
      scheduledAt,
      locationOrLink: input.locationOrLink?.trim() || interview.locationOrLink,
      instructions: input.instructions?.trim() || interview.instructions,
      status: "rescheduled",
      updatedAt: new Date(),
    })
    .where(eq(interviews.id, interview.id))
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "interview.rescheduled",
    entityType: "interview",
    entityId: interview.id,
    newValue: { scheduledAt: scheduledAt.toISOString() },
  })
  const [applicant] = await db
    .select()
    .from(accounts)
    .where(eq(accounts.id, application.applicantAccountId))
  if (applicant) {
    await notifyRecipient({
      recipientAccountId: applicant.id,
      recipientEmail: applicant.email,
      eventType: "interview.rescheduled",
      entityId: `${interview.id}:${scheduledAt.toISOString()}`,
      title: "Interview rescheduled",
      body: `An interview for ${listing.title} was rescheduled.`,
      href: `/applications/${application.id}`,
      sendEmail: true,
    })
  }
  return { ok: true }
}

export const cancelInterview = async (actor: PortalAccount, interviewId: string) => {
  const db = getDb()
  const [interview] = await db.select().from(interviews).where(eq(interviews.id, interviewId))
  if (!interview || interview.status === "cancelled") throw new Error("Interview not found")
  const [application] = await db
    .select()
    .from(applications)
    .where(eq(applications.id, interview.applicationId))
  if (!application) throw new Error("Application not found")
  const listing = await assertCanRecruit(actor, application.opportunityId)
  await db
    .update(interviews)
    .set({ status: "cancelled", updatedAt: new Date() })
    .where(eq(interviews.id, interview.id))
  await writeAudit({
    actorAccountId: actor.id,
    actorUserId: actor.userId,
    action: "interview.cancelled",
    entityType: "interview",
    entityId: interview.id,
  })
  const [applicant] = await db
    .select()
    .from(accounts)
    .where(eq(accounts.id, application.applicantAccountId))
  if (applicant) {
    await notifyRecipient({
      recipientAccountId: applicant.id,
      recipientEmail: applicant.email,
      eventType: "interview.cancelled",
      entityId: interview.id,
      title: "Interview cancelled",
      body: `An interview for ${listing.title} was cancelled.`,
      href: `/applications/${application.id}`,
      sendEmail: true,
    })
  }
  return { ok: true }
}

export const listAdminApplications = async (input: {
  query?: string
  status?: string
  stage?: string
  organisationId?: string
  employer?: string
  opportunity?: string
  opportunityId?: string
  faculty?: string
  department?: string
  level?: string
  graduationYear?: number
  from?: string
  to?: string
  page?: number
  pageSize?: number
}) => {
  const db = getDb()
  const page = Math.max(1, input.page ?? 1)
  const pageSize = Math.min(50, Math.max(1, input.pageSize ?? 20))
  const filters = []
  const status = input.status || input.stage
  if (status) filters.push(eq(applications.status, status))
  if (input.organisationId) filters.push(eq(opportunities.organisationId, input.organisationId))
  if (input.opportunityId) filters.push(eq(applications.opportunityId, input.opportunityId))
  if (input.opportunity?.trim()) filters.push(ilike(opportunities.title, `%${input.opportunity.trim()}%`))
  if (input.employer?.trim()) filters.push(ilike(organisations.name, `%${input.employer.trim()}%`))
  if (input.from) {
    const from = new Date(input.from)
    if (!Number.isNaN(from.getTime())) filters.push(sql`${applications.submittedAt} >= ${from}`)
  }
  if (input.to) {
    const to = new Date(input.to)
    if (!Number.isNaN(to.getTime())) filters.push(sql`${applications.submittedAt} <= ${to}`)
  }
  if (input.query) {
    filters.push(
      or(
        ilike(accounts.fullName, `%${input.query}%`),
        ilike(accounts.email, `%${input.query}%`),
        ilike(opportunities.title, `%${input.query}%`),
        ilike(organisations.name, `%${input.query}%`),
      )!,
    )
  }
  if (input.faculty) filters.push(eq(accounts.faculty, input.faculty))
  if (input.department) filters.push(eq(accounts.department, input.department))
  if (input.level) filters.push(eq(accounts.level, input.level))
  if (input.graduationYear) filters.push(eq(accounts.graduationYear, input.graduationYear))
  const where = filters.length ? and(...filters) : undefined
  const rows = await db
    .select({
      id: applications.id,
      opportunityId: applications.opportunityId,
      status: applications.status,
      submittedAt: applications.submittedAt,
      title: opportunities.title,
      organisationId: opportunities.organisationId,
      fullName: accounts.fullName,
      email: accounts.email,
      applicantAccountId: applications.applicantAccountId,
      centreNote: applications.centreNote,
    })
    .from(applications)
    .innerJoin(opportunities, eq(opportunities.id, applications.opportunityId))
    .innerJoin(accounts, eq(accounts.id, applications.applicantAccountId))
    .leftJoin(organisations, eq(organisations.id, opportunities.organisationId))
    .where(where)
    .orderBy(desc(applications.submittedAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize)
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(applications)
    .innerJoin(opportunities, eq(opportunities.id, applications.opportunityId))
    .innerJoin(accounts, eq(accounts.id, applications.applicantAccountId))
    .leftJoin(organisations, eq(organisations.id, opportunities.organisationId))
    .where(where)
  const academics = await loadAcademicRecords(rows.map((row) => row.applicantAccountId))
  const enriched = rows
    .map((row) => ({ ...row, ...academicOf(academics, row.applicantAccountId) }))
    .filter((row) => {
      if (input.faculty && row.faculty !== input.faculty) return false
      if (input.department && row.department !== input.department) return false
      if (input.level && row.level !== input.level) return false
      if (input.graduationYear && row.graduationYear !== input.graduationYear) return false
      return true
    })
  return { rows: enriched, total: Number(count), page, pageSize }
}

export const recordCentreNote = async (input: {
  actor: PortalAccount
  applicationId: string
  note: string
}) => {
  if (!isCentreAdmin(input.actor.role)) {
    throw new Error("Only centre administrators can record a centre note")
  }
  if (!input.note.trim()) {
    throw new Error("A centre note is required")
  }
  const db = getDb()
  const [application] = await db
    .select()
    .from(applications)
    .where(eq(applications.id, input.applicationId))
  if (!application) throw new Error("Application not found")
  await db
    .update(applications)
    .set({ centreNote: input.note.trim(), updatedAt: new Date() })
    .where(eq(applications.id, application.id))
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "application.centre_note",
    entityType: "application",
    entityId: application.id,
    newValue: { note: input.note.trim() },
  })
  return { ok: true }
}

export const pauseListingForOversight = async (input: {
  actor: PortalAccount
  opportunityId: string
  reason?: string
}) => {
  if (!isCentreAdmin(input.actor.role)) {
    throw new Error("Only centre administrators can pause a listing")
  }
  await reviewOpportunity({
    opportunityId: input.opportunityId,
    decision: "paused",
    reason: input.reason,
    actor: input.actor,
  })
  return { ok: true }
}

export const listEmployerApplications = async (input: {
  actor: PortalAccount
  opportunityId?: string
  status?: string
  from?: string
  to?: string
}) => {
  if (input.actor.role !== "employer" || !input.actor.organisationId) {
    throw new Error("Application not found")
  }
  if (!(await isApprovedOrganisation(input.actor.organisationId))) {
    throw new Error("Application not found")
  }
  const db = getDb()
  const listings = await db
    .select({ id: opportunities.id, title: opportunities.title })
    .from(opportunities)
    .where(eq(opportunities.organisationId, input.actor.organisationId))
  const listingIds = listings.map((row) => row.id)
  if (listingIds.length === 0) return { rows: [], listings }
  const rows = await db
    .select({
      id: applications.id,
      opportunityId: applications.opportunityId,
      status: applications.status,
      submittedAt: applications.submittedAt,
      fullName: accounts.fullName,
      email: accounts.email,
      title: opportunities.title,
    })
    .from(applications)
    .innerJoin(accounts, eq(accounts.id, applications.applicantAccountId))
    .innerJoin(opportunities, eq(opportunities.id, applications.opportunityId))
    .where(eq(opportunities.organisationId, input.actor.organisationId))
    .orderBy(desc(applications.submittedAt))
  const from = input.from ? new Date(input.from) : null
  const to = input.to ? new Date(input.to) : null
  return {
    listings,
    rows: rows.filter((row) => {
      if (input.opportunityId && row.opportunityId !== input.opportunityId) return false
      if (input.status && row.status !== input.status) return false
      if (from && row.submittedAt < from) return false
      if (to && row.submittedAt > to) return false
      return listingIds.includes(row.opportunityId)
    }),
  }
}

export const listOwnInterviews = async (account: PortalAccount) => {
  const db = getDb()
  return db
    .select({
      id: interviews.id,
      applicationId: interviews.applicationId,
      scheduledAt: interviews.scheduledAt,
      mode: interviews.mode,
      locationOrLink: interviews.locationOrLink,
      instructions: interviews.instructions,
      status: interviews.status,
      title: opportunities.title,
    })
    .from(interviews)
    .innerJoin(applications, eq(applications.id, interviews.applicationId))
    .innerJoin(opportunities, eq(opportunities.id, applications.opportunityId))
    .where(eq(applications.applicantAccountId, account.id))
    .orderBy(asc(interviews.scheduledAt))
}
