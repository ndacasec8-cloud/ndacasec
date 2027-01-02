import { and, desc, eq } from "drizzle-orm"
import { renderCvPdf } from "@/server/cv/pdf"
import { getDb } from "@/server/db/client"
import { cvs, documents } from "@/server/db/schema"
import { getObjectStore } from "@/server/files"
import { writeAudit } from "@/server/services/audit"
import { completeUpload, requestUpload } from "@/server/services/documents"
import { attachProfileDocument } from "@/server/services/profiles"
import type { PortalAccount } from "@/server/services/accounts"

export const CV_TEMPLATES = ["classic", "compact", "modern"] as const

export type CvEntry = Record<string, string>

export type CvSections = {
  personal?: string | CvEntry
  education?: string | CvEntry[]
  experience?: string | CvEntry[]
  skills?: string | CvEntry[]
  projects?: string | CvEntry[]
  certifications?: string | CvEntry[]
  referees?: string | CvEntry[]
  other?: string | CvEntry[]
}

const assertOwnerRole = (account: PortalAccount) => {
  if (account.role !== "student" && account.role !== "alumni") {
    throw new Error("Only students and alumni can use the CV builder")
  }
}

export const createCv = async (input: {
  account: PortalAccount
  title: string
  template: string
  sections?: CvSections
}) => {
  assertOwnerRole(input.account)
  if (!input.title.trim()) throw new Error("A CV title is required")
  if (!(CV_TEMPLATES as readonly string[]).includes(input.template)) {
    throw new Error("CV template is not available")
  }
  const db = getDb()
  const [created] = await db
    .insert(cvs)
    .values({
      accountId: input.account.id,
      title: input.title.trim(),
      template: input.template,
      sections: input.sections ?? {},
      isDefault: false,
    })
    .returning()
  await writeAudit({
    actorAccountId: input.account.id,
    actorUserId: input.account.userId,
    action: "cv.created",
    entityType: "cv",
    entityId: created.id,
  })
  return created
}

export const updateCv = async (input: {
  account: PortalAccount
  cvId: string
  title?: string
  template?: string
  sections?: CvSections
}) => {
  assertOwnerRole(input.account)
  const db = getDb()
  const [cv] = await db
    .select()
    .from(cvs)
    .where(and(eq(cvs.id, input.cvId), eq(cvs.accountId, input.account.id)))
  if (!cv) throw new Error("CV not found")
  if (input.template && !(CV_TEMPLATES as readonly string[]).includes(input.template)) {
    throw new Error("CV template is not available")
  }
  const [updated] = await db
    .update(cvs)
    .set({
      title: input.title?.trim() || cv.title,
      template: input.template ?? cv.template,
      sections: input.sections ?? cv.sections,
      updatedAt: new Date(),
    })
    .where(eq(cvs.id, cv.id))
    .returning()
  return updated
}

export const listOwnCvs = async (account: PortalAccount) => {
  assertOwnerRole(account)
  const db = getDb()
  return db.select().from(cvs).where(eq(cvs.accountId, account.id)).orderBy(desc(cvs.updatedAt))
}

export const getOwnCv = async (account: PortalAccount, cvId: string) => {
  assertOwnerRole(account)
  const db = getDb()
  const [cv] = await db
    .select()
    .from(cvs)
    .where(and(eq(cvs.id, cvId), eq(cvs.accountId, account.id)))
  if (!cv) throw new Error("CV not found")
  return cv
}

export const setDefaultCv = async (account: PortalAccount, cvId: string) => {
  const cv = await getOwnCv(account, cvId)
  const db = getDb()
  await db.update(cvs).set({ isDefault: false, updatedAt: new Date() }).where(eq(cvs.accountId, account.id))
  await db.update(cvs).set({ isDefault: true, updatedAt: new Date() }).where(eq(cvs.id, cv.id))
  return { ok: true }
}

export const exportCvPdf = async (account: PortalAccount, cvId: string) => {
  const cv = await getOwnCv(account, cvId)
  const bytes = renderCvPdf({
    title: cv.title,
    template: cv.template,
    sections: (cv.sections as Record<string, unknown>) ?? {},
  })
  const grant = await requestUpload({
    ownerAccountId: account.id,
    actorUserId: account.userId,
    filename: `${cv.title.replaceAll(" ", "-")}.pdf`,
    contentType: "application/pdf",
    byteSize: bytes.byteLength,
    purpose: "generated_cv",
  })
  const db = getDb()
  const [document] = await db.select().from(documents).where(eq(documents.id, grant.documentId))
  if (!document) throw new Error("Document not found")
  await getObjectStore().put(document.objectKey, bytes, "application/pdf")
  await completeUpload({
    documentId: document.id,
    actorAccountId: account.id,
    actorUserId: account.userId,
    canReadAny: false,
  })
  await db
    .update(cvs)
    .set({ pdfDocumentId: document.id, updatedAt: new Date() })
    .where(eq(cvs.id, cv.id))
  await writeAudit({
    actorAccountId: account.id,
    actorUserId: account.userId,
    action: "cv.exported",
    entityType: "cv",
    entityId: cv.id,
    newValue: { documentId: document.id },
  })
  return { documentId: document.id }
}

export const attachDefaultCvToProfile = async (account: PortalAccount) => {
  const db = getDb()
  const [cv] = await db
    .select()
    .from(cvs)
    .where(and(eq(cvs.accountId, account.id), eq(cvs.isDefault, true)))
  if (!cv?.pdfDocumentId) throw new Error("Export the default CV before attaching it")
  await attachProfileDocument({ account, documentId: cv.pdfDocumentId, kind: "cv" })
  return { documentId: cv.pdfDocumentId }
}
