import { createHash } from "node:crypto"
import { and, desc, eq, ilike, or, sql } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import { accounts, documents } from "@/server/db/schema"
import { getObjectStore } from "@/server/files"
import {
  detectFileKind,
  isDocumentKind,
  isImageKind,
  kindMatchesContentType,
} from "@/server/files/signatures"
import { writeAudit } from "@/server/services/audit"
import { getSetting } from "@/server/services/settings"

const ALLOWED_PURPOSES = new Set([
  "account_document",
  "profile_image",
  "verification_evidence",
  "cv",
  "supporting_document",
  "cac_certificate",
  "company_profile",
  "contact_identification",
  "application_file",
  "generated_cv",
  "siwes_form",
  "siwes_report",
  "siwes_evaluation",
  "career_resource",
  "passport_photo",
  "student_id",
  "admission_letter",
  "graduation_proof",
])

const sanitizeFilename = (filename: string): string =>
  filename.replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 120)

export const requestUpload = async (input: {
  ownerAccountId: string
  actorUserId: string
  filename: string
  contentType: string
  byteSize: number
  purpose: string
}) => {
  if (!ALLOWED_PURPOSES.has(input.purpose)) {
    throw new Error("Unsupported document purpose")
  }
  const isImage = input.purpose === "profile_image" || input.purpose === "passport_photo"
  const maxBytes = isImage
    ? Number(await getSetting("imageMaxBytes"))
    : Number(await getSetting("documentMaxBytes"))
  if (input.byteSize <= 0 || input.byteSize > maxBytes) {
    throw new Error("File size is outside the allowed limit")
  }
  const allowedTypes = isImage
    ? ["image/jpeg", "image/png", "image/webp"]
    : [
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ]
  if (!allowedTypes.includes(input.contentType)) {
    throw new Error("File type is not allowed")
  }

  const db = getDb()
  const filename = sanitizeFilename(input.filename)
  const [created] = await db
    .insert(documents)
    .values({
      ownerAccountId: input.ownerAccountId,
      purpose: input.purpose,
      objectKey: "pending",
      originalFilename: filename,
      contentType: input.contentType,
      byteSize: input.byteSize,
      status: "pending",
    })
    .returning()

  const objectKey = `${input.purpose}/${input.ownerAccountId}/${created.id}/${filename}`
  await db
    .update(documents)
    .set({ objectKey, updatedAt: new Date() })
    .where(eq(documents.id, created.id))

  await writeAudit({
    actorAccountId: input.ownerAccountId,
    actorUserId: input.actorUserId,
    action: "document.upload_granted",
    entityType: "document",
    entityId: created.id,
    newValue: { purpose: input.purpose, contentType: input.contentType, byteSize: input.byteSize },
  })
  return {
    documentId: created.id,
    upload: {
      url: `/api/files/${created.id}/content`,
      method: "PUT" as const,
      headers: { "content-type": input.contentType },
      expiresAt: new Date(Date.now() + 120_000),
    },
  }
}

export const storeUploadContent = async (input: {
  documentId: string
  actorAccountId: string
  bytes: Uint8Array
}) => {
  const db = getDb()
  const [document] = await db.select().from(documents).where(eq(documents.id, input.documentId))
  if (!document || document.ownerAccountId !== input.actorAccountId) {
    throw new Error("Document not found")
  }
  if (document.status !== "pending") {
    throw new Error("This upload is not open")
  }
  if (input.bytes.byteLength !== document.byteSize) {
    throw new Error("Uploaded file size does not match the grant")
  }
  await getObjectStore().put(document.objectKey, input.bytes, document.contentType)
  return { ok: true }
}

export const completeUpload = async (input: {
  documentId: string
  actorAccountId: string
  actorUserId: string
  canReadAny: boolean
}) => {
  const db = getDb()
  const [document] = await db.select().from(documents).where(eq(documents.id, input.documentId))
  if (!document) {
    throw new Error("Document not found")
  }
  if (document.ownerAccountId !== input.actorAccountId && !input.canReadAny) {
    throw new Error("Document not found")
  }
  const bytes = await getObjectStore().get(document.objectKey)
  if (!bytes) {
    throw new Error("Uploaded file was not found in storage")
  }
  if (bytes.byteLength !== document.byteSize) {
    await db
      .update(documents)
      .set({ status: "rejected", updatedAt: new Date() })
      .where(eq(documents.id, document.id))
    throw new Error("Uploaded file size does not match the grant")
  }
  const kind = detectFileKind(bytes)
  const imagePurpose = document.purpose === "profile_image" || document.purpose === "passport_photo"
  const typeOk = imagePurpose ? isImageKind(kind) : isDocumentKind(kind)
  if (!typeOk || !kindMatchesContentType(kind, document.contentType)) {
    await db
      .update(documents)
      .set({ status: "rejected", updatedAt: new Date() })
      .where(eq(documents.id, document.id))
    throw new Error("File signature does not match an allowed type")
  }
  const checksum = createHash("sha256").update(bytes).digest("hex")
  await db
    .update(documents)
    .set({ status: "ready", checksum, updatedAt: new Date() })
    .where(eq(documents.id, document.id))
  await writeAudit({
    actorAccountId: input.actorAccountId,
    actorUserId: input.actorUserId,
    action: "document.upload_completed",
    entityType: "document",
    entityId: document.id,
    newValue: { checksum, status: "ready" },
  })
  return { documentId: document.id, checksum }
}

export const requestDownload = async (input: {
  documentId: string
  actorAccountId: string
  actorUserId: string
  canReadAny: boolean
  viewer?: import("@/server/services/accounts").PortalAccount
}) => {
  const db = getDb()
  const [document] = await db.select().from(documents).where(eq(documents.id, input.documentId))
  if (!document || document.status !== "ready") {
    throw new Error("Document not found")
  }
  let allowed = document.ownerAccountId === input.actorAccountId || input.canReadAny
  if (!allowed && input.viewer) {
    const { canAccessApplicationDocument } = await import("@/server/services/applications")
    allowed = await canAccessApplicationDocument(input.documentId, input.viewer)
    if (!allowed) {
      const { canAccessSiwesDocument } = await import("@/server/services/siwes")
      allowed = await canAccessSiwesDocument(input.documentId, input.viewer)
    }
    if (!allowed) {
      const { canAccessClinicDocument } = await import("@/server/services/clinic")
      allowed = await canAccessClinicDocument(input.documentId, input.viewer)
    }
  }
  if (!allowed) {
    await writeAudit({
      actorAccountId: input.actorAccountId,
      actorUserId: input.actorUserId,
      action: "document.access_denied",
      entityType: "document",
      entityId: input.documentId,
    })
    throw new Error("Document not found")
  }
  const bytes = await getObjectStore().get(document.objectKey)
  if (!bytes) {
    throw new Error("Document not found")
  }
  await writeAudit({
    actorAccountId: input.actorAccountId,
    actorUserId: input.actorUserId,
    action: "document.access",
    entityType: "document",
    entityId: document.id,
  })
  return {
    download: {
      url: `/api/files/${document.id}/content`,
      expiresAt: new Date(Date.now() + 60_000),
    },
    filename: document.originalFilename,
    contentType: document.contentType,
    bytes,
  }
}

export const searchAdminDocuments = async (input: {
  query?: string
  purpose?: string
  ownerRole?: string
  status?: string
  page?: number
  pageSize?: number
}) => {
  const db = getDb()
  const page = Math.max(1, input.page ?? 1)
  const pageSize = Math.min(50, Math.max(1, input.pageSize ?? 20))
  const term = `%${input.query}%`
  const where = and(
    input.purpose ? eq(documents.purpose, input.purpose) : undefined,
    input.status ? eq(documents.status, input.status) : undefined,
    input.ownerRole ? eq(accounts.role, input.ownerRole) : undefined,
    input.query
      ? or(ilike(documents.originalFilename, term), ilike(accounts.fullName, term), ilike(accounts.email, term))
      : undefined,
  )
  const rows = await db
    .select({
      id: documents.id,
      purpose: documents.purpose,
      filename: documents.originalFilename,
      status: documents.status,
      byteSize: documents.byteSize,
      createdAt: documents.createdAt,
      ownerName: accounts.fullName,
      ownerEmail: accounts.email,
      ownerRole: accounts.role,
    })
    .from(documents)
    .innerJoin(accounts, eq(accounts.id, documents.ownerAccountId))
    .where(where)
    .orderBy(desc(documents.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize)
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(documents)
    .innerJoin(accounts, eq(accounts.id, documents.ownerAccountId))
    .where(where)
  return { rows, total: Number(count), page, pageSize }
}
