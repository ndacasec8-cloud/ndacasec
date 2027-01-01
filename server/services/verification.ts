import { and, desc, eq } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import {
  accounts,
  importJobs,
  studentProfiles,
  verificationCases,
  verificationListRows,
  verificationLists,
} from "@/server/db/schema"
import {
  ALUMNI_TEMPLATE,
  STUDENT_TEMPLATE,
  normaliseMatric,
  normaliseName,
  parseCsv,
} from "@/server/identity/csv"
import { writeAudit } from "@/server/services/audit"
import { notifyAdministrators, notifyRecipient } from "@/server/services/notifications"
import { getSetting } from "@/server/services/settings"
import type { PortalAccount } from "@/server/services/accounts"

export const listTemplate = (kind: "student" | "alumni") =>
  kind === "student" ? STUDENT_TEMPLATE : ALUMNI_TEMPLATE

export const importVerificationList = async (input: {
  kind: "student" | "alumni"
  csv: string
  actor: PortalAccount
}) => {
  const rows = parseCsv(input.csv)
  const errors: { line: number; message: string }[] = []
  const accepted: {
    matricNumber: string
    fullName: string
    department?: string
    level?: string
    graduationYear?: number
    email?: string
  }[] = []

  rows.forEach((row, index) => {
    const line = index + 2
    const matric = normaliseMatric(row.matric_number ?? "")
    const fullName = (row.full_name ?? "").trim()
    if (!matric || !fullName) {
      errors.push({ line, message: "matric_number and full_name are required" })
      return
    }
    if (input.kind === "alumni" && !row.graduation_year) {
      errors.push({ line, message: "graduation_year is required for alumni lists" })
      return
    }
    accepted.push({
      matricNumber: matric,
      fullName,
      department: row.department || undefined,
      level: row.level || undefined,
      graduationYear: row.graduation_year ? Number(row.graduation_year) : undefined,
      email: row.email || undefined,
    })
  })

  const db = getDb()
  const [list] = await db
    .insert(verificationLists)
    .values({
      kind: input.kind,
      importedBy: input.actor.id,
      rowCount: accepted.length,
    })
    .returning()

  for (const row of accepted) {
    await db.insert(verificationListRows).values({
      listId: list.id,
      matricNumber: row.matricNumber,
      fullName: row.fullName,
      department: row.department ?? null,
      level: row.level ?? null,
      graduationYear: row.graduationYear ?? null,
      email: row.email ?? null,
    })
  }

  const [job] = await db
    .insert(importJobs)
    .values({
      kind: input.kind === "student" ? "student_list" : "alumni_list",
      actorAccountId: input.actor.id,
      acceptedCount: accepted.length,
      rejectedCount: errors.length,
      errorReport: errors,
    })
    .returning()

  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "verification.import",
    entityType: "verification_list",
    entityId: list.id,
    newValue: { kind: input.kind, accepted: accepted.length, rejected: errors.length },
  })

  await rematchPendingAccounts(input.kind)
  return { listId: list.id, jobId: job.id, accepted: accepted.length, errors }
}

const latestListId = async (kind: "student" | "alumni") => {
  const db = getDb()
  const [list] = await db
    .select()
    .from(verificationLists)
    .where(eq(verificationLists.kind, kind))
    .orderBy(desc(verificationLists.createdAt))
    .limit(1)
  return list?.id ?? null
}

export const matchListRow = async (
  kind: "student" | "alumni",
  matricNumber: string,
  fullName: string,
) => {
  const listId = await latestListId(kind)
  if (!listId) {
    return null
  }
  const db = getDb()
  const rows = await db
    .select()
    .from(verificationListRows)
    .where(
      and(
        eq(verificationListRows.listId, listId),
        eq(verificationListRows.matricNumber, normaliseMatric(matricNumber)),
      ),
    )
  return rows.find((row) => normaliseName(row.fullName) === normaliseName(fullName)) ?? null
}

export const applyVerificationAfterEmail = async (account: PortalAccount) => {
  if (account.role !== "student" && account.role !== "alumni") {
    const db = getDb()
    await db
      .update(accounts)
      .set({ status: "active", updatedAt: new Date() })
      .where(eq(accounts.id, account.id))
    return "active" as const
  }

  const required = Boolean(await getSetting("studentVerificationRequired"))
  const db = getDb()
  if (!required) {
    await db
      .update(accounts)
      .set({ status: "active", updatedAt: new Date() })
      .where(eq(accounts.id, account.id))
    await writeAudit({
      actorAccountId: account.id,
      actorUserId: account.userId,
      action: "verification.skipped",
      entityType: "account",
      entityId: account.id,
    })
    return "active" as const
  }

  if (!account.matricNumber) {
    await db
      .update(accounts)
      .set({ status: "pending_verification", updatedAt: new Date() })
      .where(eq(accounts.id, account.id))
    return "pending_verification" as const
  }

  const matched =
    account.matricNumber &&
    (await matchListRow(account.role, account.matricNumber, account.fullName))
  if (matched) {
    await db
      .update(accounts)
      .set({ status: "active", updatedAt: new Date() })
      .where(eq(accounts.id, account.id))
    await writeAudit({
      actorAccountId: account.id,
      actorUserId: account.userId,
      action: "verification.matched",
      entityType: "account",
      entityId: account.id,
    })
    return "active" as const
  }

  await db
    .update(accounts)
    .set({ status: "pending_verification", updatedAt: new Date() })
    .where(eq(accounts.id, account.id))
  await db
    .insert(verificationCases)
    .values({
      accountId: account.id,
      kind: account.role,
      status: "pending",
    })
    .onConflictDoNothing()
  await writeAudit({
    actorAccountId: account.id,
    actorUserId: account.userId,
    action: "verification.pending",
    entityType: "account",
    entityId: account.id,
  })
  return "pending_verification" as const
}

export const rematchPendingAccounts = async (kind: "student" | "alumni") => {
  const db = getDb()
  const pending = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.role, kind), eq(accounts.status, "pending_verification")))
  for (const row of pending) {
    if (!row.matricNumber) continue
    const matched = await matchListRow(kind, row.matricNumber, row.fullName)
    if (!matched) continue
    await db
      .update(accounts)
      .set({ status: "active", updatedAt: new Date() })
      .where(eq(accounts.id, row.id))
    await db
      .update(verificationCases)
      .set({ status: "approved", updatedAt: new Date() })
      .where(eq(verificationCases.accountId, row.id))
  }
}

export const attachEvidence = async (account: PortalAccount, documentId: string) => {
  if (account.status !== "pending_verification") {
    throw new Error("Evidence is only accepted while verification is pending")
  }
  const db = getDb()
  await db
    .update(verificationCases)
    .set({ evidenceDocumentId: documentId, updatedAt: new Date() })
    .where(eq(verificationCases.accountId, account.id))
  await writeAudit({
    actorAccountId: account.id,
    actorUserId: account.userId,
    action: "verification.evidence",
    entityType: "account",
    entityId: account.id,
    newValue: { documentId },
  })
  await notifyAdministrators({
    eventType: "admin.verification",
    entityId: account.id,
    title: "Verification evidence submitted",
    body: "A pending account uploaded verification evidence.",
    href: "/admin/verification",
  })
}

export const listPendingCases = async () => {
  const db = getDb()
  return db
    .select({
      id: verificationCases.id,
      accountId: verificationCases.accountId,
      kind: verificationCases.kind,
      status: verificationCases.status,
      evidenceDocumentId: verificationCases.evidenceDocumentId,
      reason: verificationCases.reason,
      createdAt: verificationCases.createdAt,
      fullName: accounts.fullName,
      email: accounts.email,
      matricNumber: accounts.matricNumber,
    })
    .from(verificationCases)
    .leftJoin(accounts, eq(verificationCases.accountId, accounts.id))
    .where(eq(verificationCases.status, "pending"))
    .orderBy(desc(verificationCases.createdAt))
}

export const reviewCase = async (input: {
  caseId: string
  decision: "approved" | "rejected"
  reason?: string
  actor: PortalAccount
}) => {
  if (input.decision === "rejected" && !input.reason?.trim()) {
    throw new Error("A rejection reason is required")
  }
  const db = getDb()
  const [current] = await db
    .select()
    .from(verificationCases)
    .where(eq(verificationCases.id, input.caseId))
  if (!current || current.status !== "pending") {
    throw new Error("Verification case not found")
  }
  await db
    .update(verificationCases)
    .set({
      status: input.decision,
      reason: input.reason ?? null,
      reviewedBy: input.actor.id,
      reviewedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(verificationCases.id, input.caseId))
  await db
    .update(accounts)
    .set({
      status: input.decision === "approved" ? "active" : "rejected",
      updatedAt: new Date(),
    })
    .where(eq(accounts.id, current.accountId))

  const [subject] = await db.select().from(accounts).where(eq(accounts.id, current.accountId))
  if (subject && input.decision === "approved" && subject.role === "student" && current.kind === "alumni") {
    const { convertStudentToAlumni } = await import("@/server/services/alumni-campus")
    const [profile] = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.accountId, subject.id))
    await convertStudentToAlumni({
      actor: input.actor,
      accountId: subject.id,
      graduationYear: profile?.graduationYear ?? subject.graduationYear ?? new Date().getFullYear(),
      conversion: "verification",
    })
  }
  if (subject) {
    await notifyRecipient({
      recipientAccountId: subject.id,
      recipientEmail: subject.email,
      eventType: `verification.${input.decision}`,
      entityId: current.id,
      title: input.decision === "approved" ? "Verification approved" : "Verification rejected",
      body:
        input.decision === "approved"
          ? "Your account verification was approved."
          : `Your account verification was rejected. ${input.reason}`,
      href: "/account",
      sendEmail: true,
    })
    await notifyAdministrators({
      eventType: "admin.verification",
      entityId: current.id,
      title: "Verification reviewed",
      body: `A verification case was ${input.decision}.`,
      href: "/admin/verification",
    })
  }

  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: `verification.${input.decision}`,
    entityType: "verification_case",
    entityId: current.id,
    previousValue: { status: current.status },
    newValue: { status: input.decision, reason: input.reason ?? null },
  })
}

export const canUseGatedFunctions = (account: PortalAccount): boolean =>
  account.status === "active"

export const listImportHistory = async () => {
  const db = getDb()
  return db.select().from(importJobs).orderBy(desc(importJobs.createdAt)).limit(50)
}
