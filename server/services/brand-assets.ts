import { eq } from "drizzle-orm"
import { detectFileKind } from "@/server/files/signatures"
import { getObjectStore } from "@/server/files"
import { getDb } from "@/server/db/client"
import { brandAssets } from "@/server/db/schema"
import type { PortalAccount } from "@/server/services/accounts"

const ALLOWED = new Set(["logo", "favicon", "hero-1", "hero-2", "hero-3", "hero-4", "hero-5", "hero-6"])

export const storeBrandAsset = async (input: {
  actor: PortalAccount
  assetId: string
  bytes: Uint8Array
}) => {
  if (input.actor.role !== "system_admin") throw new Error("Overlay not found")
  if (!ALLOWED.has(input.assetId)) throw new Error("Unknown brand asset")
  if (input.bytes.byteLength > 2_000_000) throw new Error("Brand images must be 2 MB or smaller")
  const kind = detectFileKind(input.bytes)
  if (kind !== "jpeg" && kind !== "png" && kind !== "webp") {
    throw new Error("Brand images must be JPEG, PNG, or WebP")
  }
  const contentType = kind === "png" ? "image/png" : kind === "webp" ? "image/webp" : "image/jpeg"
  const objectKey = `brand/${input.assetId}`
  await getObjectStore().put(objectKey, input.bytes, contentType)
  const db = getDb()
  await db
    .insert(brandAssets)
    .values({
      id: input.assetId,
      objectKey,
      contentType,
      byteSize: input.bytes.byteLength,
      updatedBy: input.actor.id,
    })
    .onConflictDoUpdate({
      target: brandAssets.id,
      set: {
        objectKey,
        contentType,
        byteSize: input.bytes.byteLength,
        updatedAt: new Date(),
        updatedBy: input.actor.id,
      },
    })
  return { src: `/api/brand/${input.assetId}`, contentType }
}

export const readBrandAsset = async (assetId: string) => {
  const db = getDb()
  const [row] = await db.select().from(brandAssets).where(eq(brandAssets.id, assetId))
  if (!row) return null
  const bytes = await getObjectStore().get(row.objectKey)
  if (!bytes) return null
  return { bytes, contentType: row.contentType }
}
