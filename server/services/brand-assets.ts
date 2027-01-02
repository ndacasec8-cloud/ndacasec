import { randomUUID } from "node:crypto"
import { eq } from "drizzle-orm"
import sharp from "sharp"
import { processBrandImage } from "@/server/brand/process-image"
import { detectFileKind } from "@/server/files/signatures"
import { getObjectStore } from "@/server/files"
import { getDb } from "@/server/db/client"
import { brandAssets } from "@/server/db/schema"
import type { PortalAccount } from "@/server/services/accounts"

const ALLOWED = new Set([
  "logo",
  "favicon",
  "hero-1",
  "hero-2",
  "hero-3",
  "hero-4",
  "hero-5",
  "hero-6",
  "team-1",
  "team-2",
  "team-3",
  "team-4",
  "team-5",
  "team-6",
  "team-7",
  "team-8",
  "team-9",
  "team-10",
  "team-11",
  "team-12",
  "about",
])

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
  const processed =
    input.assetId === "logo" || input.assetId === "favicon"
      ? await processBrandImage(input.bytes, { trimTransparent: input.assetId === "logo" })
      : null
  const aboutWebp =
    input.assetId === "about"
      ? new Uint8Array(await sharp(input.bytes, { failOn: "none" }).rotate().webp({ quality: 82 }).toBuffer())
      : null
  const bytes = aboutWebp ?? processed?.bytes ?? input.bytes
  const contentType = aboutWebp
    ? "image/webp"
    : processed?.contentType ?? (kind === "png" ? "image/png" : kind === "webp" ? "image/webp" : "image/jpeg")
  // Store each upload under a unique versioned ID so draft uploads never overwrite the live published image.
  const id = `${input.assetId}-${randomUUID()}`
  const objectKey = `brand/${id}`
  await getObjectStore().put(objectKey, bytes, contentType)
  await getDb().insert(brandAssets).values({
    id,
    objectKey,
    contentType,
    byteSize: bytes.byteLength,
    updatedBy: input.actor.id,
  })
  return { src: `/api/brand/${id}`, contentType, warnings: processed?.warnings ?? [] }
}

export const isVersionedBrandAsset = (assetId: string) => /-[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(assetId)

export const readBrandAsset = async (assetId: string) => {
  const db = getDb()
  const [row] = await db.select().from(brandAssets).where(eq(brandAssets.id, assetId))
  if (!row) return null
  const bytes = await getObjectStore().get(row.objectKey)
  if (!bytes) return null
  return { bytes, contentType: row.contentType }
}
