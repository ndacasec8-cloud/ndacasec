import { and, asc, desc, eq, ilike, inArray, or } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import {
  accounts,
  applications,
  atRiskFlags,
  bookings,
  caseNotes,
  followUpTasks,
} from "@/server/db/schema"
import { academicOf, loadAcademicRecords } from "@/server/services/academic"
import { writeAudit } from "@/server/services/audit"
import { isProfileComplete } from "@/server/services/profiles"
import type { PortalAccount } from "@/server/services/accounts"
import { isCentreAdmin } from "@/server/auth/roles"

const STAFF_READ_ROLES = new Set(["counsellor", "casec_admin", "system_admin"])

const assertStaff = (actor: PortalAccount) => {
  if (!STAFF_READ_ROLES.has(actor.role)) {
    throw new Error("Case notes are not available")
  }
}

const assertSubject = async (accountId: string) => {
  const db = getDb()
  const [subject] = await db.select().from(accounts).where(eq(accounts.id, accountId))
  if (!subject || (subject.role !== "student" && subject.role !== "alumni")) {
    throw new Error("Account not found")
  }
  return subject
}

export const createCaseNote = async (input: {
  actor: PortalAccount
  subjectAccountId: string
  body: string
}) => {
  assertStaff(input.actor)
  if (!input.body.trim()) throw new Error("A case note is required")
  await assertSubject(input.subjectAccountId)
  const db = getDb()
  const [created] = await db
    .insert(caseNotes)
    .values({
      subjectAccountId: input.subjectAccountId,
      authorAccountId: input.actor.id,
      body: input.body.trim(),
    })
    .returning()
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "case_note.created",
    entityType: "case_note",
    entityId: created.id,
    newValue: { subjectAccountId: input.subjectAccountId },
  })
  return created
}

export const listCaseSubjects = async (actor: PortalAccount) => {
  assertStaff(actor)
  const db = getDb()
  const rows = await db
    .select({
      id: accounts.id,
      fullName: accounts.fullName,
      email: accounts.email,
      role: accounts.role,
    })
    .from(accounts)
    .where(and(inArray(accounts.role, ["student", "alumni"]), eq(accounts.status, "active")))
    .orderBy(asc(accounts.fullName))
    .limit(200)
  const academics = await loadAcademicRecords(rows.map((row) => row.id))
  return rows.map((row) => ({ ...row, ...academicOf(academics, row.id) }))
}

export const listCaseNotes = async (actor: PortalAccount, subjectAccountId: string) => {
  if (!STAFF_READ_ROLES.has(actor.role)) {
    throw new Error("Case notes are not available")
  }
  await assertSubject(subjectAccountId)
  await writeAudit({
    actorAccountId: actor.id,
    actorUserId: actor.userId,
    action: "case_note.accessed",
    entityType: "account",
    entityId: subjectAccountId,
  })
  const db = getDb()
  return db
    .select()
    .from(caseNotes)
    .where(eq(caseNotes.subjectAccountId, subjectAccountId))
    .orderBy(desc(caseNotes.createdAt))
}

export const createFollowUp = async (input: {
  actor: PortalAccount
  subjectAccountId: string
  title: string
  dueAt: string
}) => {
  assertStaff(input.actor)
  if (!input.title.trim()) throw new Error("A follow-up title is required")
  const dueAt = new Date(input.dueAt)
  if (Number.isNaN(dueAt.getTime())) throw new Error("Follow-up due date is invalid")
  await assertSubject(input.subjectAccountId)
  const db = getDb()
  const [created] = await db
    .insert(followUpTasks)
    .values({
      subjectAccountId: input.subjectAccountId,
      authorAccountId: input.actor.id,
      title: input.title.trim(),
      dueAt,
      status: "open",
    })
    .returning()
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "follow_up.created",
    entityType: "follow_up_task",
    entityId: created.id,
  })
  return created
}

export const listFollowUps = async (
  actor: PortalAccount,
  input: { subjectAccountId?: string; query?: string; status?: string } | string = {},
) => {
  assertStaff(actor)
  const filters =
    typeof input === "string" ? { subjectAccountId: input } : (input ?? {})
  const db = getDb()
  const term = filters.query?.trim() ? `%${filters.query.trim()}%` : null
  return db
    .select()
    .from(followUpTasks)
    .where(
      and(
        filters.subjectAccountId ? eq(followUpTasks.subjectAccountId, filters.subjectAccountId) : undefined,
        filters.status ? eq(followUpTasks.status, filters.status) : undefined,
        term ? ilike(followUpTasks.title, term) : undefined,
      ),
    )
    .orderBy(desc(followUpTasks.dueAt))
}

export const completeFollowUp = async (actor: PortalAccount, taskId: string) => {
  assertStaff(actor)
  const db = getDb()
  const [task] = await db.select().from(followUpTasks).where(eq(followUpTasks.id, taskId))
  if (!task) throw new Error("Follow-up not found")
  await db
    .update(followUpTasks)
    .set({ status: "done", updatedAt: new Date() })
    .where(eq(followUpTasks.id, taskId))
  return { ok: true }
}

export const setAtRiskFlag = async (input: {
  actor: PortalAccount
  subjectAccountId: string
  reasonCategory: "empty_profile" | "no_applications" | "missed_appointments" | "staff_judgement"
  note?: string
  active?: boolean
}) => {
  if (input.actor.role !== "counsellor" && !isCentreAdmin(input.actor.role)) {
    throw new Error("At-risk flags are not available")
  }
  await assertSubject(input.subjectAccountId)
  const db = getDb()
  const [existing] = await db
    .select()
    .from(atRiskFlags)
    .where(
      and(
        eq(atRiskFlags.subjectAccountId, input.subjectAccountId),
        eq(atRiskFlags.reasonCategory, input.reasonCategory),
        eq(atRiskFlags.active, true),
      ),
    )
  if (input.active === false) {
    if (existing) {
      await db
        .update(atRiskFlags)
        .set({ active: false, updatedAt: new Date() })
        .where(eq(atRiskFlags.id, existing.id))
    }
    await writeAudit({
      actorAccountId: input.actor.id,
      actorUserId: input.actor.userId,
      action: "at_risk.cleared",
      entityType: "account",
      entityId: input.subjectAccountId,
      newValue: { reasonCategory: input.reasonCategory },
    })
    return { ok: true }
  }
  if (existing) return existing
  const [created] = await db
    .insert(atRiskFlags)
    .values({
      subjectAccountId: input.subjectAccountId,
      reasonCategory: input.reasonCategory,
      note: input.note ?? null,
      source: "manual",
      active: true,
      createdBy: input.actor.id,
    })
    .returning()
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "at_risk.flagged",
    entityType: "at_risk_flag",
    entityId: created.id,
    newValue: { reasonCategory: input.reasonCategory },
  })
  return created
}

export const listAtRisk = async (
  actor: PortalAccount,
  input: { query?: string; reason?: string; faculty?: string; department?: string; level?: string; graduationYear?: number } = {},
) => {
  if (actor.role !== "counsellor" && !isCentreAdmin(actor.role)) {
    throw new Error("At-risk flags are not available")
  }
  const db = getDb()
  const term = input.query?.trim() ? `%${input.query.trim()}%` : null
  const rows = await db
    .select({
      id: atRiskFlags.id,
      subjectAccountId: atRiskFlags.subjectAccountId,
      reasonCategory: atRiskFlags.reasonCategory,
      note: atRiskFlags.note,
      source: atRiskFlags.source,
      fullName: accounts.fullName,
      email: accounts.email,
    })
    .from(atRiskFlags)
    .innerJoin(accounts, eq(accounts.id, atRiskFlags.subjectAccountId))
    .where(
      and(
        eq(atRiskFlags.active, true),
        input.reason ? eq(atRiskFlags.reasonCategory, input.reason) : undefined,
        term
          ? or(
              ilike(accounts.fullName, term),
              ilike(accounts.email, term),
              ilike(atRiskFlags.note, term),
            )
          : undefined,
      ),
    )
    .orderBy(desc(atRiskFlags.createdAt))
  const academics = await loadAcademicRecords(rows.map((row) => row.subjectAccountId))
  return rows
    .map((row) => ({ ...row, ...academicOf(academics, row.subjectAccountId) }))
    .filter((row) => {
      if (input.faculty && row.faculty !== input.faculty) return false
      if (input.department && row.department !== input.department) return false
      if (input.level && row.level !== input.level) return false
      if (input.graduationYear && row.graduationYear !== input.graduationYear) return false
      return true
    })
}

export const raiseAutomaticAtRisk = async () => {
  const db = getDb()
  const students = await db.select().from(accounts).where(eq(accounts.role, "student"))
  let raised = 0
  for (const student of students) {
    if (student.status !== "active") continue
    const portal = {
      id: student.id,
      userId: student.userId,
      role: "student" as const,
      status: "active" as const,
      fullName: student.fullName,
      email: student.email,
      matricNumber: student.matricNumber,
      faculty: student.faculty,
      department: student.department,
      level: student.level,
      graduationYear: student.graduationYear,
      phone: student.phone,
      organisationId: student.organisationId,
    }
    const ageMs = Date.now() - student.createdAt.getTime()
    if (ageMs > 14 * 24 * 60 * 60 * 1000 && !(await isProfileComplete(portal))) {
      const [existing] = await db
        .select()
        .from(atRiskFlags)
        .where(
          and(
            eq(atRiskFlags.subjectAccountId, student.id),
            eq(atRiskFlags.reasonCategory, "empty_profile"),
            eq(atRiskFlags.active, true),
          ),
        )
      if (!existing) {
        await db.insert(atRiskFlags).values({
          subjectAccountId: student.id,
          reasonCategory: "empty_profile",
          note: "Profile remained incomplete after the configured period",
          source: "automatic",
          active: true,
        })
        raised += 1
      }
    }
    const apps = await db
      .select()
      .from(applications)
      .where(eq(applications.applicantAccountId, student.id))
    if (apps.length === 0 && ageMs > 30 * 24 * 60 * 60 * 1000) {
      const [existing] = await db
        .select()
        .from(atRiskFlags)
        .where(
          and(
            eq(atRiskFlags.subjectAccountId, student.id),
            eq(atRiskFlags.reasonCategory, "no_applications"),
            eq(atRiskFlags.active, true),
          ),
        )
      if (!existing) {
        await db.insert(atRiskFlags).values({
          subjectAccountId: student.id,
          reasonCategory: "no_applications",
          note: "No applications recorded in the active recruitment period",
          source: "automatic",
          active: true,
        })
        raised += 1
      }
    }
    const missed = await db
      .select()
      .from(bookings)
      .where(and(eq(bookings.requesterAccountId, student.id), eq(bookings.status, "cancelled")))
    if (missed.length >= 2) {
      const [existing] = await db
        .select()
        .from(atRiskFlags)
        .where(
          and(
            eq(atRiskFlags.subjectAccountId, student.id),
            eq(atRiskFlags.reasonCategory, "missed_appointments"),
            eq(atRiskFlags.active, true),
          ),
        )
      if (!existing) {
        await db.insert(atRiskFlags).values({
          subjectAccountId: student.id,
          reasonCategory: "missed_appointments",
          note: "Repeated cancelled counselling appointments",
          source: "automatic",
          active: true,
        })
        raised += 1
      }
    }
  }
  return raised
}
