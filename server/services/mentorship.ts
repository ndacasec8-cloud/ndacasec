import { and, desc, eq } from "drizzle-orm"
import { alias } from "drizzle-orm/pg-core"
import { getDb, getSql } from "@/server/db/client"
import { accounts, alumniProfiles, mentorProfiles, mentoringRequests } from "@/server/db/schema"
import { writeAudit } from "@/server/services/audit"
import { requireModule } from "@/server/services/configuration"
import { notifyRecipient } from "@/server/services/notifications"
import { getSetting } from "@/server/services/settings"
import type { PortalAccount } from "@/server/services/accounts"
import { isCentreAdmin } from "@/server/auth/roles"

const facultyFor = async (accountId: string) => {
  const sql = getSql()
  const cols = await sql<{ table_name: string }[]>`
    SELECT table_name FROM information_schema.columns
    WHERE table_schema = 'public' AND column_name = 'faculty'
      AND table_name IN ('alumni_profiles', 'accounts')
  `
  if (cols.some((row) => row.table_name === "alumni_profiles")) {
    const [row] = await sql<{ faculty: string | null }[]>`SELECT faculty FROM alumni_profiles WHERE account_id = ${accountId}`
    return row?.faculty ?? null
  }
  if (cols.some((row) => row.table_name === "accounts")) {
    const [row] = await sql<{ faculty: string | null }[]>`SELECT faculty FROM accounts WHERE id = ${accountId}`
    return row?.faculty ?? null
  }
  return null
}

export const getOwnMentorProfile = async (account: PortalAccount) => {
  const db = getDb()
  const [row] = await db.select().from(mentorProfiles).where(eq(mentorProfiles.accountId, account.id))
  return (
    row ?? {
      accountId: account.id,
      offering: false,
      expertise: [] as string[],
      industry: null,
      availability: "not_available",
      capacity: 3,
      preferredMode: "either",
      bio: null,
      hiddenByStaff: false,
    }
  )
}

export const saveMentorProfile = async (input: {
  account: PortalAccount
  offering: boolean
  expertise: string[]
  industry?: string
  availability: "available" | "limited" | "not_available"
  capacity: number
  preferredMode: "online" | "in_person" | "either"
  bio?: string
}) => {
  await requireModule("alumni")
  if (input.account.role !== "alumni" && input.account.role !== "counsellor") {
    throw new Error("Mentoring request not found")
  }
  const db = getDb()
  await db
    .insert(mentorProfiles)
    .values({
      accountId: input.account.id,
      offering: input.offering,
      expertise: input.expertise,
      industry: input.industry ?? null,
      availability: input.availability,
      capacity: Math.max(1, input.capacity),
      preferredMode: input.preferredMode,
      bio: input.bio ?? null,
    })
    .onConflictDoUpdate({
      target: mentorProfiles.accountId,
      set: {
        offering: input.offering,
        expertise: input.expertise,
        industry: input.industry ?? null,
        availability: input.availability,
        capacity: Math.max(1, input.capacity),
        preferredMode: input.preferredMode,
        bio: input.bio ?? null,
        updatedAt: new Date(),
      },
    })
  return { ok: true }
}

export const searchMentors = async (input: {
  viewer: PortalAccount
  expertise?: string
  industry?: string
  availability?: string
  faculty?: string
  query?: string
}) => {
  await requireModule("alumni")
  if (!["student", "alumni", "counsellor", "casec_admin", "system_admin"].includes(input.viewer.role)) {
    throw new Error("Mentoring request not found")
  }
  const db = getDb()
  const rows = await db
    .select({
      accountId: mentorProfiles.accountId,
      offering: mentorProfiles.offering,
      expertise: mentorProfiles.expertise,
      industry: mentorProfiles.industry,
      availability: mentorProfiles.availability,
      capacity: mentorProfiles.capacity,
      preferredMode: mentorProfiles.preferredMode,
      bio: mentorProfiles.bio,
      hiddenByStaff: mentorProfiles.hiddenByStaff,
      fullName: accounts.fullName,
      role: accounts.role,
      status: accounts.status,
      avatarStatus: accounts.avatarStatus,
      avatarUpdatedAt: accounts.avatarUpdatedAt,
      department: alumniProfiles.department,
      jobTitle: alumniProfiles.jobTitle,
      employer: alumniProfiles.currentEmployer,
    })
    .from(mentorProfiles)
    .innerJoin(accounts, eq(accounts.id, mentorProfiles.accountId))
    .leftJoin(alumniProfiles, eq(alumniProfiles.accountId, mentorProfiles.accountId))
  const staff = isCentreAdmin(input.viewer.role)
  const visible = []
  for (const row of rows) {
    if (!staff && (!row.offering || row.hiddenByStaff || row.availability === "not_available" || row.status !== "active")) {
      continue
    }
    if (input.industry && row.industry !== input.industry) continue
    if (input.availability && row.availability !== input.availability) continue
    if (input.expertise && !row.expertise.some((tag) => tag.toLowerCase() === input.expertise!.toLowerCase())) continue
    const faculty = await facultyFor(row.accountId)
    if (input.faculty && faculty !== input.faculty) continue
    if (input.query && !`${row.fullName} ${row.bio ?? ""} ${row.expertise.join(" ")}`.toLowerCase().includes(input.query.toLowerCase())) {
      continue
    }
    visible.push({
      ...row,
      faculty,
      avatarReady: row.avatarStatus === "ready",
      avatarVersion: row.avatarUpdatedAt?.getTime() ?? null,
    })
  }
  return visible
}

export const requestMentorship = async (input: {
  account: PortalAccount
  mentorAccountId: string
  goal: string
  message: string
}) => {
  await requireModule("alumni")
  if (!(await getSetting("mentoringEnabled"))) throw new Error("Mentoring is turned off")
  if (input.account.role !== "student" && input.account.role !== "alumni") {
    throw new Error("Only students and alumni can request mentoring")
  }
  if (!input.message.trim() || !input.goal.trim()) throw new Error("A goal and message are required")
  const db = getDb()
  const [mentor] = await db.select().from(mentorProfiles).where(eq(mentorProfiles.accountId, input.mentorAccountId))
  if (!mentor?.offering || mentor.hiddenByStaff || mentor.availability === "not_available") {
    throw new Error("This mentor is not available")
  }
  const active = await db
    .select()
    .from(mentoringRequests)
    .where(and(eq(mentoringRequests.mentorAccountId, input.mentorAccountId), eq(mentoringRequests.status, "accepted")))
  if (active.length >= mentor.capacity) throw new Error("This mentor is at capacity")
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
      goal: input.goal.trim(),
      message: input.message.trim(),
      status: "pending",
    })
    .returning()
  const [mentorAccount] = await db.select().from(accounts).where(eq(accounts.id, input.mentorAccountId))
  if (mentorAccount) {
    await notifyRecipient({
      recipientAccountId: mentorAccount.id,
      recipientEmail: mentorAccount.email,
      eventType: "mentorship.updated",
      entityId: created.id,
      title: "New mentorship request",
      body: `${input.account.fullName} asked for mentorship.`,
      href: "/my-mentorship?tab=received",
      sendEmail: false,
    })
  }
  return created
}

export const respondToMentorship = async (input: {
  account: PortalAccount
  requestId: string
  decision: "accepted" | "declined"
  note?: string
  scheduledAt?: string
}) => {
  const db = getDb()
  const [request] = await db.select().from(mentoringRequests).where(eq(mentoringRequests.id, input.requestId))
  if (!request || request.mentorAccountId !== input.account.id || request.status !== "pending") {
    throw new Error("Mentoring request not found")
  }
  await db
    .update(mentoringRequests)
    .set({
      status: input.decision,
      decisionNote: input.note?.trim() || null,
      scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : null,
      updatedAt: new Date(),
    })
    .where(eq(mentoringRequests.id, request.id))
  if (input.decision === "accepted" && input.scheduledAt) {
    const { enqueueJob } = await import("@/server/jobs/queue")
    await enqueueJob({
      jobType: "mentoring_reminder",
      idempotencyKey: `mentoring.reminder:${request.id}`,
      payload: { requestId: request.id },
    })
  }
  const [requester] = await db.select().from(accounts).where(eq(accounts.id, request.requesterAccountId))
  if (requester) {
    await notifyRecipient({
      recipientAccountId: requester.id,
      recipientEmail: requester.email,
      eventType: "mentorship.updated",
      entityId: request.id,
      title: "Mentorship request updated",
      body: `Your mentorship request was ${input.decision}.`,
      href: "/my-mentorship",
      sendEmail: false,
    })
  }
  return { ok: true }
}

export const cancelMentorship = async (account: PortalAccount, requestId: string) => {
  const db = getDb()
  const [request] = await db.select().from(mentoringRequests).where(eq(mentoringRequests.id, requestId))
  if (!request || request.requesterAccountId !== account.id || request.status !== "pending") {
    throw new Error("Mentoring request not found")
  }
  await db
    .update(mentoringRequests)
    .set({ status: "cancelled", updatedAt: new Date() })
    .where(eq(mentoringRequests.id, request.id))
  return { ok: true }
}

export const listMyMentorship = async (account: PortalAccount) => {
  const db = getDb()
  const mentor = alias(accounts, "mentor")
  const requester = alias(accounts, "requester")
  const rows = await db
    .select({
      id: mentoringRequests.id,
      status: mentoringRequests.status,
      goal: mentoringRequests.goal,
      message: mentoringRequests.message,
      decisionNote: mentoringRequests.decisionNote,
      scheduledAt: mentoringRequests.scheduledAt,
      mentorAccountId: mentoringRequests.mentorAccountId,
      requesterAccountId: mentoringRequests.requesterAccountId,
      mentorName: mentor.fullName,
      requesterName: requester.fullName,
    })
    .from(mentoringRequests)
    .innerJoin(mentor, eq(mentor.id, mentoringRequests.mentorAccountId))
    .innerJoin(requester, eq(requester.id, mentoringRequests.requesterAccountId))
    .where(
      account.role === "alumni" || account.role === "counsellor"
        ? eq(mentoringRequests.mentorAccountId, account.id)
        : eq(mentoringRequests.requesterAccountId, account.id),
    )
    .orderBy(desc(mentoringRequests.updatedAt))
  const mine = await db
    .select({
      id: mentoringRequests.id,
      status: mentoringRequests.status,
      goal: mentoringRequests.goal,
      message: mentoringRequests.message,
      decisionNote: mentoringRequests.decisionNote,
      scheduledAt: mentoringRequests.scheduledAt,
      mentorAccountId: mentoringRequests.mentorAccountId,
      requesterAccountId: mentoringRequests.requesterAccountId,
      mentorName: mentor.fullName,
      requesterName: requester.fullName,
    })
    .from(mentoringRequests)
    .innerJoin(mentor, eq(mentor.id, mentoringRequests.mentorAccountId))
    .innerJoin(requester, eq(requester.id, mentoringRequests.requesterAccountId))
    .where(eq(mentoringRequests.requesterAccountId, account.id))
  const combined = [...rows, ...mine].filter((row, index, all) => all.findIndex((item) => item.id === row.id) === index)
  return {
    pending: combined.filter((row) => row.status === "pending" && row.requesterAccountId === account.id),
    received: combined.filter((row) => row.status === "pending" && row.mentorAccountId === account.id),
    active: combined.filter((row) => row.status === "accepted"),
  }
}

export const listMentorshipForStaff = async (actor: PortalAccount) => {
  if (!isCentreAdmin(actor.role)) throw new Error("Mentoring request not found")
  const db = getDb()
  const mentor = alias(accounts, "mentor")
  const requester = alias(accounts, "requester")
  const requests = await db
    .select({
      id: mentoringRequests.id,
      status: mentoringRequests.status,
      goal: mentoringRequests.goal,
      message: mentoringRequests.message,
      mentorName: mentor.fullName,
      requesterName: requester.fullName,
      mentorAccountId: mentoringRequests.mentorAccountId,
    })
    .from(mentoringRequests)
    .innerJoin(mentor, eq(mentor.id, mentoringRequests.mentorAccountId))
    .innerJoin(requester, eq(requester.id, mentoringRequests.requesterAccountId))
    .orderBy(desc(mentoringRequests.updatedAt))
  const mentors = await db
    .select({
      accountId: mentorProfiles.accountId,
      fullName: accounts.fullName,
      offering: mentorProfiles.offering,
      hiddenByStaff: mentorProfiles.hiddenByStaff,
      availability: mentorProfiles.availability,
    })
    .from(mentorProfiles)
    .innerJoin(accounts, eq(accounts.id, mentorProfiles.accountId))
  return { requests, mentors }
}

export const moderateMentor = async (input: {
  actor: PortalAccount
  accountId: string
  action: "hide" | "show" | "remove"
}) => {
  if (!isCentreAdmin(input.actor.role)) throw new Error("Mentoring request not found")
  const db = getDb()
  if (input.action === "remove") {
    await db
      .update(mentorProfiles)
      .set({ offering: false, hiddenByStaff: true, availability: "not_available", updatedAt: new Date() })
      .where(eq(mentorProfiles.accountId, input.accountId))
  } else {
    await db
      .update(mentorProfiles)
      .set({ hiddenByStaff: input.action === "hide", updatedAt: new Date() })
      .where(eq(mentorProfiles.accountId, input.accountId))
  }
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "mentorship.moderated",
    entityType: "mentor_profile",
    entityId: input.accountId,
    newValue: { action: input.action },
  })
  return { ok: true }
}
