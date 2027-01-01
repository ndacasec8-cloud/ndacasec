import { completeUpload, requestUpload } from "@/server/services/documents"
import { getObjectStore } from "@/server/files"
import { attachProfileDocument } from "@/server/services/profiles"
import type { PortalAccount } from "@/server/services/accounts"
import type { ProfileDocumentKind } from "@/server/services/document-packs"

const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34])
const png = Uint8Array.from(
  atob(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  ),
  (char) => char.charCodeAt(0),
)

export const attachPackDocument = async (
  account: PortalAccount,
  kind: ProfileDocumentKind,
) => {
  const image = kind === "passport_photo"
  const filename = image ? "photo.png" : `${kind}.pdf`
  const contentType = image ? "image/png" : "application/pdf"
  const bytes = image ? png : pdf
  const purpose = kind === "cv" ? "cv" : kind
  const grant = await requestUpload({
    ownerAccountId: account.id,
    actorUserId: account.userId,
    filename,
    contentType,
    byteSize: bytes.byteLength,
    purpose,
  })
  await getObjectStore().put(
    `${purpose}/${account.id}/${grant.documentId}/${filename}`,
    bytes,
    contentType,
  )
  await completeUpload({
    documentId: grant.documentId,
    actorAccountId: account.id,
    actorUserId: account.userId,
    canReadAny: false,
  })
  await attachProfileDocument({ account, documentId: grant.documentId, kind })
  return grant.documentId
}

export const attachStudentPack = async (account: PortalAccount, graduate = false) => {
  const { getOwnProfile } = await import("@/server/services/profiles")
  const profile = await getOwnProfile(account)
  const kinds = new Set(profile.documents.map((row) => row.kind))
  if (!kinds.has("cv")) await attachPackDocument(account, "cv")
  if (!kinds.has("passport_photo")) await attachPackDocument(account, "passport_photo")
  if (graduate) {
    if (!kinds.has("graduation_proof")) await attachPackDocument(account, "graduation_proof")
  } else if (!kinds.has("student_id") && !kinds.has("admission_letter")) {
    await attachPackDocument(account, "student_id")
  }
}
