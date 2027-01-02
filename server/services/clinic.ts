import { and, desc, eq, ilike, or } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import { accounts, cvClinicCases, cvClinicEvents, cvs, documents } from "@/server/db/schema"
import { academicOf, loadAcademicRecords } from "@/server/services/academic"
import { writeAudit } from "@/server/services/audit"
import { requireModule } from "@/server/services/configuration"
import { notifyRecipient } from "@/server/services/notifications"
import type { PortalAccount } from "@/server/services/accounts"
import { isCentreAdmin } from "@/server/auth/roles"

const assertStudent = (account: PortalAccount) => {
  if (account.role !== "student" && account.role !== "alumni") {
    throw new Error("Only students and alumni can use the CV clinic")
  }
}

const assertReviewer = (account: PortalAccount) => {
  if (account.role !== "counsellor" && !isCentreAdmin(account.role)) {
    throw new Error("Clinic review is not available")
  }
}

const recordEvent = async (input: {
  caseId: string
  actorAccountId: string
  action: string
  comment?: string
}) => {
  const db = getDb()
  await db.insert(cvClinicEvents).values({
    caseId: input.caseId,
    actorAccountId: input.actorAccountId,
    action: input.action,
    comment: input.comment ?? null,
  })
}

export const submitClinicCase = async (input: {
  account: PortalAccount
  cvId?: string
  documentId?: string
  note?: string
}) => {
  await requireModule("cvClinic")
  assertStudent(input.account)
  if (!input.cvId && !input.documentId) {
    throw new Error("A CV file or generated CV is required")
  }
  const db = getDb()
  if (input.cvId) {
    const [cv] = await db.select().from(cvs).where(eq(cvs.id, input.cvId))
    if (!cv || cv.accountId !== input.account.id) throw new Error("CV not found")
  }
  if (input.documentId) {
    const [document] = await db.select().from(documents).where(eq(documents.id, input.documentId))
    if (!document || document.ownerAccountId !== input.account.id) {
      throw new Error("Document not found")
    }
  }
  const [created] = await db
    .insert(cvClinicCases)
    .values({
      accountId: input.account.id,
      cvId: input.cvId ?? null,
      documentId: input.documentId ?? null,
      note: input.note ?? null,
      status: "submitted",
    })
    .returning()
  await recordEvent({
    caseId: created.id,
    actorAccountId: input.account.id,
    action: "submitted",
    comment: input.note,
  })
  await writeAudit({
    actorAccountId: input.account.id,
    actorUserId: input.account.userId,
    action: "clinic.submitted",
    entityType: "cv_clinic_case",
    entityId: created.id,
  })
  return created
}

export const listOwnClinicCases = async (account: PortalAccount) => {
  await requireModule("cvClinic")
  assertStudent(account)
  const db = getDb()
  return db
    .select()
    .from(cvClinicCases)
    .where(eq(cvClinicCases.accountId, account.id))
    .orderBy(desc(cvClinicCases.createdAt))
}

export const listClinicQueue = async (
  actor: PortalAccount,
  input: { query?: string; status?: string; faculty?: string; department?: string; level?: string; graduationYear?: number } = {},
) => {
  await requireModule("cvClinic")
  assertReviewer(actor)
  const db = getDb()
  const term = input.query?.trim() ? `%${input.query.trim()}%` : null
  const rows = await db
    .select({
      id: cvClinicCases.id,
      status: cvClinicCases.status,
      note: cvClinicCases.note,
      documentId: cvClinicCases.documentId,
      cvId: cvClinicCases.cvId,
      pdfDocumentId: cvs.pdfDocumentId,
      createdAt: cvClinicCases.createdAt,
      accountId: accounts.id,
      fullName: accounts.fullName,
    })
    .from(cvClinicCases)
    .innerJoin(accounts, eq(accounts.id, cvClinicCases.accountId))
    .leftJoin(cvs, eq(cvs.id, cvClinicCases.cvId))
    .where(
      and(
        input.status ? eq(cvClinicCases.status, input.status) : undefined,
        term ? or(ilike(accounts.fullName, term), ilike(accounts.email, term), ilike(cvClinicCases.note, term)) : undefined,
      ),
    )
    .orderBy(desc(cvClinicCases.createdAt))
  const academics = await loadAcademicRecords(rows.map((row) => row.accountId))
  return rows
    .map((row) => ({
      ...row,
      ...academicOf(academics, row.accountId),
      documentId: row.documentId ?? row.pdfDocumentId,
    }))
    .filter((row) => {
      if (input.faculty && row.faculty !== input.faculty) return false
      if (input.department && row.department !== input.department) return false
      if (input.level && row.level !== input.level) return false
      if (input.graduationYear && row.graduationYear !== input.graduationYear) return false
      return true
    })
}

export const canAccessClinicDocument = async (documentId: string, viewer: PortalAccount) => {
  if (viewer.role !== "counsellor" && !isCentreAdmin(viewer.role)) return false
  const db = getDb()
  const [clinicCase] = await db
    .select({ id: cvClinicCases.id })
    .from(cvClinicCases)
    .where(eq(cvClinicCases.documentId, documentId))
  if (clinicCase) return true
  const [generated] = await db
    .select({ id: cvClinicCases.id })
    .from(cvClinicCases)
    .innerJoin(cvs, eq(cvs.id, cvClinicCases.cvId))
    .where(eq(cvs.pdfDocumentId, documentId))
  return Boolean(generated)
}

export const getClinicCase = async (actor: PortalAccount, caseId: string) => {
  await requireModule("cvClinic")
  const db = getDb()
  const [clinicCase] = await db.select().from(cvClinicCases).where(eq(cvClinicCases.id, caseId))
  if (!clinicCase) throw new Error("Clinic case not found")
  const isOwner = clinicCase.accountId === actor.id
  const isReviewer = actor.role === "counsellor" || isCentreAdmin(actor.role)
  if (!isOwner && !isReviewer) throw new Error("Clinic case not found")
  const events = await db
    .select()
    .from(cvClinicEvents)
    .where(eq(cvClinicEvents.caseId, caseId))
    .orderBy(cvClinicEvents.createdAt)
  return { clinicCase, events }
}

export const claimClinicCase = async (actor: PortalAccount, caseId: string) => {
  await requireModule("cvClinic")
  assertReviewer(actor)
  const db = getDb()
  const [clinicCase] = await db.select().from(cvClinicCases).where(eq(cvClinicCases.id, caseId))
  if (!clinicCase) throw new Error("Clinic case not found")
  if (clinicCase.status !== "submitted" && clinicCase.status !== "needs_revision") {
    throw new Error("This clinic case cannot be claimed")
  }
  await db
    .update(cvClinicCases)
    .set({
      status: "claimed",
      reviewerAccountId: actor.id,
      updatedAt: new Date(),
    })
    .where(eq(cvClinicCases.id, caseId))
  await recordEvent({ caseId, actorAccountId: actor.id, action: "claimed" })
  return { ok: true }
}

export const reviewClinicCase = async (input: {
  actor: PortalAccount
  caseId: string
  decision: "needs_revision" | "accepted"
  comment: string
}) => {
  await requireModule("cvClinic")
  assertReviewer(input.actor)
  if (!input.comment.trim()) throw new Error("A review comment is required")
  const db = getDb()
  const [clinicCase] = await db
    .select()
    .from(cvClinicCases)
    .where(eq(cvClinicCases.id, input.caseId))
  if (!clinicCase) throw new Error("Clinic case not found")
  if (clinicCase.reviewerAccountId && clinicCase.reviewerAccountId !== input.actor.id) {
    throw new Error("Clinic case not found")
  }
  await db
    .update(cvClinicCases)
    .set({
      status: input.decision,
      reviewerAccountId: input.actor.id,
      updatedAt: new Date(),
    })
    .where(eq(cvClinicCases.id, input.caseId))
  await recordEvent({
    caseId: input.caseId,
    actorAccountId: input.actor.id,
    action: input.decision,
    comment: input.comment.trim(),
  })
  const [owner] = await db.select().from(accounts).where(eq(accounts.id, clinicCase.accountId))
  if (owner) {
    await notifyRecipient({
      recipientAccountId: owner.id,
      recipientEmail: owner.email,
      eventType: "clinic.decision",
      entityId: `${clinicCase.id}:${input.decision}:${Date.now()}`,
      title: "CV clinic update",
      body:
        input.decision === "accepted"
          ? "Your CV clinic submission was accepted."
          : "Your CV clinic submission needs revision.",
      href: "/cv-clinic",
      sendEmail: true,
    })
  }
  return { ok: true }
}

export const resubmitClinicCase = async (input: {
  account: PortalAccount
  caseId: string
  documentId?: string
  cvId?: string
  note?: string
}) => {
  await requireModule("cvClinic")
  assertStudent(input.account)
  const db = getDb()
  const [clinicCase] = await db
    .select()
    .from(cvClinicCases)
    .where(eq(cvClinicCases.id, input.caseId))
  if (!clinicCase || clinicCase.accountId !== input.account.id) {
    throw new Error("Clinic case not found")
  }
  if (clinicCase.status !== "needs_revision") {
    throw new Error("Only cases that need revision can be resubmitted")
  }
  await db
    .update(cvClinicCases)
    .set({
      status: "submitted",
      documentId: input.documentId ?? clinicCase.documentId,
      cvId: input.cvId ?? clinicCase.cvId,
      note: input.note ?? clinicCase.note,
      updatedAt: new Date(),
    })
    .where(eq(cvClinicCases.id, clinicCase.id))
  await recordEvent({
    caseId: clinicCase.id,
    actorAccountId: input.account.id,
    action: "resubmitted",
    comment: input.note,
  })
  return { ok: true }
}
