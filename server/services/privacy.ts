import { and, desc, eq, ilike, or } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import {
  accounts,
  applications,
  notifications,
  privacyRequests,
  sessions,
  studentProfiles,
  alumniProfiles,
} from "@/server/db/schema"
import { writeAudit } from "@/server/services/audit"
import { notifyRecipient } from "@/server/services/notifications"
import type { PortalAccount } from "@/server/services/accounts"
import { isCentreAdmin } from "@/server/auth/roles"

export const submitPrivacyRequest = async (input: {
  account: PortalAccount
  kind: "export" | "correction" | "deletion"
  details?: string
}) => {
  const db = getDb()
  const [created] = await db
    .insert(privacyRequests)
    .values({
      accountId: input.account.id,
      kind: input.kind,
      details: input.details ?? null,
      status: "submitted",
    })
    .returning()
  await writeAudit({
    actorAccountId: input.account.id,
    actorUserId: input.account.userId,
    action: "privacy.requested",
    entityType: "privacy_request",
    entityId: created.id,
    newValue: { kind: input.kind },
  })
  return created
}

export const listOwnPrivacyRequests = async (account: PortalAccount) => {
  const db = getDb()
  return db
    .select()
    .from(privacyRequests)
    .where(eq(privacyRequests.accountId, account.id))
    .orderBy(desc(privacyRequests.createdAt))
}

export const listPrivacyQueue = async (
  actor: PortalAccount,
  input: { query?: string; status?: string; kind?: string } = {},
) => {
  if (!isCentreAdmin(actor.role)) throw new Error("Privacy request not found")
  const db = getDb()
  const term = input.query?.trim() ? `%${input.query.trim()}%` : null
  return db
    .select({
      id: privacyRequests.id,
      accountId: privacyRequests.accountId,
      kind: privacyRequests.kind,
      status: privacyRequests.status,
      details: privacyRequests.details,
      outcome: privacyRequests.outcome,
      createdAt: privacyRequests.createdAt,
      fullName: accounts.fullName,
      email: accounts.email,
    })
    .from(privacyRequests)
    .innerJoin(accounts, eq(accounts.id, privacyRequests.accountId))
    .where(
      and(
        input.status ? eq(privacyRequests.status, input.status) : undefined,
        input.kind ? eq(privacyRequests.kind, input.kind) : undefined,
        term ? or(ilike(accounts.fullName, term), ilike(accounts.email, term)) : undefined,
      ),
    )
    .orderBy(desc(privacyRequests.createdAt))
}

export const exportPersonalData = async (accountId: string) => {
  const db = getDb()
  const [account] = await db.select().from(accounts).where(eq(accounts.id, accountId))
  if (!account) throw new Error("Account not found")
  const [student] = await db
    .select()
    .from(studentProfiles)
    .where(eq(studentProfiles.accountId, accountId))
  const [alumni] = await db
    .select()
    .from(alumniProfiles)
    .where(eq(alumniProfiles.accountId, accountId))
  const apps = await db
    .select()
    .from(applications)
    .where(eq(applications.applicantAccountId, accountId))
  const notices = await db
    .select()
    .from(notifications)
    .where(eq(notifications.recipientAccountId, accountId))
  return {
    account: {
      fullName: account.fullName,
      email: account.email,
      role: account.role,
      status: account.status,
      faculty: account.faculty,
      department: account.department,
      level: account.level,
      graduationYear: account.graduationYear,
    },
    profile: student ?? alumni ?? null,
    applications: apps.map((row) => ({ id: row.id, status: row.status })),
    notifications: notices.map((row) => ({ title: row.title, createdAt: row.createdAt })),
  }
}

export const downloadPrivacyExport = async (actor: PortalAccount, requestId: string) => {
  const db = getDb()
  const [request] = await db.select().from(privacyRequests).where(eq(privacyRequests.id, requestId))
  if (!request || request.kind !== "export" || request.status !== "fulfilled") {
    throw new Error("Privacy request not found")
  }
  if (!isCentreAdmin(actor.role) && request.accountId !== actor.id) {
    throw new Error("Privacy request not found")
  }
  const exportPayload = await exportPersonalData(request.accountId)
  await writeAudit({
    actorAccountId: actor.id,
    actorUserId: actor.userId,
    action: "privacy.export_downloaded",
    entityType: "privacy_request",
    entityId: request.id,
  })
  return { requestId: request.id, exportPayload }
}

export const fulfilPrivacyRequest = async (input: {
  actor: PortalAccount
  requestId: string
  decision: "fulfilled" | "rejected"
  outcome?: string
}) => {
  if (!isCentreAdmin(input.actor.role)) throw new Error("Privacy request not found")
  const db = getDb()
  const [request] = await db
    .select()
    .from(privacyRequests)
    .where(eq(privacyRequests.id, input.requestId))
  if (!request) throw new Error("Privacy request not found")
  if (request.status !== "submitted" && request.status !== "pending") {
    throw new Error("This privacy request has already been decided")
  }
  const outcome = input.outcome?.trim() ?? ""
  if (outcome.length < 3) throw new Error("A reason is required")
  let exportPayload: unknown = null
  if (input.decision === "fulfilled" && request.kind === "export") {
    exportPayload = await exportPersonalData(request.accountId)
  }
  if (input.decision === "fulfilled" && request.kind === "deletion") {
    await db
      .update(accounts)
      .set({
        status: "deactivated",
        fullName: "Deleted user",
        phone: null,
        updatedAt: new Date(),
      })
      .where(eq(accounts.id, request.accountId))
    const [subjectAccount] = await db.select().from(accounts).where(eq(accounts.id, request.accountId))
    if (subjectAccount) {
      await db.delete(sessions).where(eq(sessions.userId, subjectAccount.userId))
    }
  }
  await db
    .update(privacyRequests)
    .set({
      status: input.decision,
      outcome,
      handledBy: input.actor.id,
      updatedAt: new Date(),
    })
    .where(eq(privacyRequests.id, request.id))
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "privacy.fulfilled",
    entityType: "privacy_request",
    entityId: request.id,
    newValue: { decision: input.decision, kind: request.kind },
  })
  const [subject] = await db.select().from(accounts).where(eq(accounts.id, request.accountId))
  if (subject) {
    await notifyRecipient({
      recipientAccountId: subject.id,
      recipientEmail: subject.email,
      eventType: "privacy.updated",
      entityId: request.id,
      title: "Privacy request updated",
      body: `Your ${request.kind} request was ${input.decision}.`,
      href: "/account",
      sendEmail: true,
    })
  }
  return { requestId: request.id, exportPayload }
}
