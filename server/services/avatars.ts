import { eq } from "drizzle-orm"
import sharp from "sharp"
import { getDb } from "@/server/db/client"
import { accounts } from "@/server/db/schema"
import { getObjectStore } from "@/server/files"
import { enqueueJob } from "@/server/jobs/queue"
import { writeAudit } from "@/server/services/audit"
import type { PortalAccount } from "@/server/services/accounts"
import { isCentreAdmin } from "@/server/auth/roles"

const MAX_BYTES = 5 * 1024 * 1024

const originalKey = (accountId: string) => `avatar/${accountId}/original`
const sizedKey = (accountId: string, size: 128 | 512) => `avatar/${accountId}/${size}.webp`

const isHeic = (bytes: Uint8Array) => {
  if (bytes.length < 12) return false
  const brand = Buffer.from(bytes.subarray(4, 12)).toString("ascii")
  return brand.startsWith("ftyp") && /heic|heif|mif1|msf1/i.test(brand)
}

const isAllowedImage = (bytes: Uint8Array, contentType: string) => {
  const type = contentType.toLowerCase()
  const jpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  const png =
    bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
  const webp =
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  if (jpeg && (type === "image/jpeg" || type === "image/jpg" || type === "")) return true
  if (png && (type === "image/png" || type === "")) return true
  if (webp && (type === "image/webp" || type === "")) return true
  if (isHeic(bytes) && (type.includes("heic") || type.includes("heif") || type === "" || type === "application/octet-stream")) {
    return true
  }
  return false
}

export const avatarUrl = (accountId: string, size: 128 | 512, updatedAt?: Date | null) =>
  `/api/avatars/${accountId}/${size}${updatedAt ? `?v=${updatedAt.getTime()}` : ""}`

export const uploadAvatar = async (input: {
  account: PortalAccount
  bytes: Uint8Array
  contentType: string
}) => {
  if (input.bytes.byteLength <= 0 || input.bytes.byteLength > MAX_BYTES) {
    throw new Error("Profile picture must be 5 MB or smaller")
  }
  if (!isAllowedImage(input.bytes, input.contentType)) {
    throw new Error("Use a JPEG, PNG, WebP, or HEIC picture")
  }
  const store = getObjectStore()
  await store.put(originalKey(input.account.id), input.bytes, input.contentType || "application/octet-stream")
  const db = getDb()
  await db
    .update(accounts)
    .set({ avatarStatus: "processing", avatarUpdatedAt: new Date(), updatedAt: new Date() })
    .where(eq(accounts.id, input.account.id))
  await enqueueJob({
    jobType: "process_avatar",
    idempotencyKey: `avatar.process:${input.account.id}:${Date.now()}`,
    payload: { accountId: input.account.id },
  })
  // Convert now as well so the picture is ready even if the worker is behind.
  await processAvatar(input.account.id)
  const [row] = await db.select().from(accounts).where(eq(accounts.id, input.account.id))
  return { status: row?.avatarStatus ?? "processing", updatedAt: row?.avatarUpdatedAt ?? null }
}

export const processAvatar = async (accountId: string) => {
  const store = getObjectStore()
  const original = await store.get(originalKey(accountId))
  if (!original) {
    const db = getDb()
    const [row] = await db.select().from(accounts).where(eq(accounts.id, accountId))
    return { ready: row?.avatarStatus === "ready" }
  }
  try {
    const image = sharp(Buffer.from(original), { failOn: "none" }).rotate()
    const main = await image.clone().resize(512, 512, { fit: "cover" }).webp({ quality: 80 }).toBuffer()
    const thumb = await image.clone().resize(128, 128, { fit: "cover" }).webp({ quality: 80 }).toBuffer()
    await store.put(sizedKey(accountId, 512), main, "image/webp")
    await store.put(sizedKey(accountId, 128), thumb, "image/webp")
    await store.delete(originalKey(accountId))
    const db = getDb()
    await db
      .update(accounts)
      .set({ avatarStatus: "ready", avatarUpdatedAt: new Date(), updatedAt: new Date() })
      .where(eq(accounts.id, accountId))
    return { ready: true }
  } catch {
    throw new Error("The picture could not be processed")
  }
}

export const readAvatar = async (accountId: string, size: 128 | 512) => {
  const db = getDb()
  const [row] = await db.select().from(accounts).where(eq(accounts.id, accountId))
  if (!row || row.avatarStatus !== "ready") return null
  const bytes = await getObjectStore().get(sizedKey(accountId, size))
  if (!bytes) return null
  return { bytes, updatedAt: row.avatarUpdatedAt }
}

export const removeAvatar = async (input: {
  actor: PortalAccount
  accountId: string
  reason?: string
}) => {
  if (input.actor.id !== input.accountId && !isCentreAdmin(input.actor.role)) {
    throw new Error("Account not found")
  }
  const store = getObjectStore()
  await store.delete(originalKey(input.accountId))
  await store.delete(sizedKey(input.accountId, 512))
  await store.delete(sizedKey(input.accountId, 128))
  const db = getDb()
  await db
    .update(accounts)
    .set({ avatarStatus: "none", avatarUpdatedAt: new Date(), updatedAt: new Date() })
    .where(eq(accounts.id, input.accountId))
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: input.actor.id === input.accountId ? "avatar.removed" : "avatar.removed_by_admin",
    entityType: "account",
    entityId: input.accountId,
    newValue: { reason: input.reason ?? null },
  })
  return { ok: true }
}

export const avatarState = async (accountId: string) => {
  const db = getDb()
  const [row] = await db
    .select({
      avatarStatus: accounts.avatarStatus,
      avatarUpdatedAt: accounts.avatarUpdatedAt,
    })
    .from(accounts)
    .where(eq(accounts.id, accountId))
  return {
    ready: row?.avatarStatus === "ready",
    updatedAt: row?.avatarUpdatedAt ?? null,
  }
}
