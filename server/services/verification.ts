import { randomUUID } from "node:crypto"
import { and, asc, desc, eq, ilike, ne, or, sql } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import {
  accounts,
  documents,
  importJobs,
  profileDocuments,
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
import { sendableReason } from "@/server/review/reason"
import { assertDecision, verificationDecisions, type VerificationDecision } from "@/server/review/transitions"
import { getAcademicProfile } from "@/server/services/account-admin"
import { academicOf, loadAcademicRecords } from "@/server/services/academic"
import { writeAudit } from "@/server/services/audit"
import { notifyAdministrators, notifyRecipient } from "@/server/services/notifications"
import { getSetting } from "@/server/services/settings"
import type { PortalAccount } from "@/server/services/accounts"
import { isUuid } from "@/ui/query"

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
    faculty?: string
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
      faculty: row.faculty || undefined,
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
      faculty: row.faculty ?? null,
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
    body: `${account.fullName} uploaded verification evidence.`,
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

export const searchVerificationCases = async (input: {
  query?: string
  status?: string
  kind?: string
  page?: number
  pageSize?: number
}) => {
  const db = getDb()
  const page = Math.max(1, input.page ?? 1)
  const pageSize = Math.min(input.pageSize === 2000 ? 2000 : 50, Math.max(1, input.pageSize ?? 20))
  const term = `%${input.query}%`
  const where = and(
    ne(accounts.status, "retired"),
    input.status ? eq(verificationCases.status, input.status) : undefined,
    input.kind ? eq(verificationCases.kind, input.kind) : undefined,
    input.query
      ? or(ilike(accounts.fullName, term), ilike(accounts.email, term), ilike(accounts.matricNumber, term))
      : undefined,
  )
  const rows = await db
    .select({
      id: verificationCases.id,
      kind: verificationCases.kind,
      status: verificationCases.status,
      createdAt: verificationCases.createdAt,
      fullName: accounts.fullName,
      matricNumber: accounts.matricNumber,
      accountId: accounts.id,
      faculty: accounts.faculty,
      department: accounts.department,
      level: accounts.level,
      graduationYear: accounts.graduationYear,
    })
    .from(verificationCases)
    .innerJoin(accounts, eq(accounts.id, verificationCases.accountId))
    .where(where)
    .orderBy(asc(verificationCases.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize)
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(verificationCases)
    .innerJoin(accounts, eq(accounts.id, verificationCases.accountId))
    .where(where)
  const academics = await loadAcademicRecords(rows.map((row) => row.accountId))
  return {
    rows: rows.map((row) => ({ ...row, ...academicOf(academics, row.accountId) })),
    total: Number(count),
    page,
    pageSize,
  }
}

const NOT_REVIEWABLE = ["suspended", "deactivated", "retired"]

export const getVerificationForReview = async (caseId: string) => {
  const db = getDb()
  const [row] = isUuid(caseId)
    ? await db
        .select({ verification: verificationCases, account: accounts })
        .from(verificationCases)
        .innerJoin(accounts, eq(accounts.id, verificationCases.accountId))
        .where(eq(verificationCases.id, caseId))
    : []
  if (!row) throw new Error("Verification case not found")
  const { verification, account } = row
  const [attached, [evidence], profile] = await Promise.all([
    db
      .select({ documentId: documents.id, kind: profileDocuments.kind, filename: documents.originalFilename })
      .from(profileDocuments)
      .innerJoin(documents, eq(documents.id, profileDocuments.documentId))
      .where(and(eq(profileDocuments.accountId, account.id), eq(documents.status, "ready"))),
    db
      .select({ documentId: documents.id, filename: documents.originalFilename })
      .from(documents)
      .where(and(eq(documents.id, verification.evidenceDocumentId ?? account.id), eq(documents.status, "ready"))),
    getAcademicProfile(account.id, account.role),
  ])
  return {
    verification,
    account,
    profile,
    evidence: [
      ...(evidence && !attached.some((file) => file.documentId === evidence.documentId)
        ? [{ ...evidence, kind: "evidence" }]
        : []),
      ...attached,
    ],
    reviewable: !NOT_REVIEWABLE.includes(account.status),
  }
}

export const reviewCase = async (input: {
  caseId: string
  decision: VerificationDecision
  reason?: string
  actor: PortalAccount
}) => {
  const reason = sendableReason(input.reason, input.decision === "rejected")
  const { current, subject } = await getDb().transaction(async (tx) => {
    const [found] = isUuid(input.caseId)
      ? await tx.select().from(verificationCases).where(eq(verificationCases.id, input.caseId)).for("update")
      : []
    if (!found) {
      throw new Error("Verification case not found")
    }
    assertDecision(verificationDecisions(found.status), input.decision)
    const [person] = await tx.select().from(accounts).where(eq(accounts.id, found.accountId)).for("update")
    if (!person || NOT_REVIEWABLE.includes(person.status)) {
      throw new Error("This account cannot be verified while it has no access. Restore it from Users first.")
    }
    await tx
      .update(verificationCases)
      .set({
        status: input.decision,
        reason,
        reviewedBy: input.actor.id,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(verificationCases.id, found.id))
    await tx
      .update(accounts)
      .set({ status: input.decision === "approved" ? "active" : "rejected", updatedAt: new Date() })
      .where(eq(accounts.id, person.id))
    await writeAudit(
      {
        actorAccountId: input.actor.id,
        actorUserId: input.actor.userId,
        action: `verification.${input.decision}`,
        entityType: "verification_case",
        entityId: found.id,
        previousValue: { status: found.status },
        newValue: { status: input.decision, reason },
      },
      tx,
    )
    return { current: found, subject: person }
  })

  if (input.decision === "approved" && subject.role === "student" && current.kind === "alumni") {
    const { convertStudentToAlumni } = await import("@/server/services/alumni-campus")
    const profile = await getAcademicProfile(subject.id, subject.role)
    await convertStudentToAlumni({
      actor: input.actor,
      accountId: subject.id,
      graduationYear: profile?.graduationYear ?? subject.graduationYear ?? new Date().getFullYear(),
      conversion: "verification",
    })
  }
  const eventVersion = randomUUID()
  await notifyRecipient({
    recipientAccountId: subject.id,
    recipientEmail: subject.email,
    eventType: `verification.${input.decision}`,
    entityId: current.id,
    eventVersion,
    title: `Verification ${input.decision}`,
    body: `Your account verification was ${input.decision}.${reason ? ` Reason: ${reason}` : ""}`,
    href: "/account",
    sendEmail: true,
  })
  await notifyAdministrators({
    eventType: "admin.verification",
    entityId: current.id,
    eventVersion,
    title: "Verification reviewed",
    body: `A verification case was ${input.decision}.`,
    href: `/admin/verification/${current.id}`,
  })
}

export const canUseGatedFunctions = (account: PortalAccount): boolean =>
  account.status === "active"

export const listImportHistory = async () => {
  const db = getDb()
  return db
    .select({
      id: importJobs.id,
      kind: importJobs.kind,
      acceptedCount: importJobs.acceptedCount,
      rejectedCount: importJobs.rejectedCount,
      createdAt: importJobs.createdAt,
      importedBy: accounts.fullName,
    })
    .from(importJobs)
    .leftJoin(accounts, eq(importJobs.actorAccountId, accounts.id))
    .orderBy(desc(importJobs.createdAt))
    .limit(50)
}
