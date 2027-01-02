import { and, asc, eq } from "drizzle-orm"
import sharp from "sharp"
import { getDb } from "@/server/db/client"
import { eventImages, events, opportunities } from "@/server/db/schema"
import { getObjectStore } from "@/server/files"
import { enqueueJob } from "@/server/jobs/queue"
import { writeAudit } from "@/server/services/audit"
import type { PortalAccount } from "@/server/services/accounts"
import { isCentreAdmin } from "@/server/auth/roles"

const MAX_BYTES = 5 * 1024 * 1024

const isHeic = (bytes: Uint8Array) => {
  if (bytes.length < 12) return false
  const brand = Buffer.from(bytes.subarray(4, 12)).toString("ascii")
  return brand.startsWith("ftyp") && /heic|heif|mif1|msf1/i.test(brand)
}

export const isAllowedListingImage = (bytes: Uint8Array) => {
  const jpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  const png = bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
  const webp =
    bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46
  return jpeg || png || webp || isHeic(bytes)
}

const eventKey = (imageId: string, size: "original" | "1600" | "480") =>
  size === "original" ? `event-images/${imageId}/original` : `event-images/${imageId}/${size}.webp`

const opportunityKey = (opportunityId: string, size: "original" | "1600" | "480") =>
  size === "original" ? `opportunity-images/${opportunityId}/original` : `opportunity-images/${opportunityId}/${size}.webp`

const convert = async (original: Uint8Array) => {
  const image = sharp(Buffer.from(original), { failOn: "none" }).rotate()
  const main = await image.clone().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer()
  const thumb = await image.clone().resize({ width: 480, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer()
  return { main, thumb }
}

export const processEventImage = async (imageId: string) => {
  const store = getObjectStore()
  const original = await store.get(eventKey(imageId, "original"))
  if (!original) return { ready: false }
  const converted = await convert(original)
  await store.put(eventKey(imageId, "1600"), converted.main, "image/webp")
  await store.put(eventKey(imageId, "480"), converted.thumb, "image/webp")
  await store.delete(eventKey(imageId, "original"))
  const db = getDb()
  await db.update(eventImages).set({ status: "ready", updatedAt: new Date() }).where(eq(eventImages.id, imageId))
  return { ready: true }
}

export const processOpportunityImage = async (opportunityId: string) => {
  const store = getObjectStore()
  const original = await store.get(opportunityKey(opportunityId, "original"))
  if (!original) return { ready: false }
  const converted = await convert(original)
  await store.put(opportunityKey(opportunityId, "1600"), converted.main, "image/webp")
  await store.put(opportunityKey(opportunityId, "480"), converted.thumb, "image/webp")
  await store.delete(opportunityKey(opportunityId, "original"))
  const db = getDb()
  await db
    .update(opportunities)
    .set({ imageStatus: "ready", imageUpdatedAt: new Date(), updatedAt: new Date() })
    .where(eq(opportunities.id, opportunityId))
  return { ready: true }
}

export const coverImagesForEvents = async (eventIds: string[]) => {
  const map = new Map<string, string>()
  if (eventIds.length === 0) return map
  const db = getDb()
  const rows = await db.select().from(eventImages).orderBy(asc(eventImages.position))
  for (const row of rows) {
    if (!eventIds.includes(row.eventId) || row.status !== "ready" || map.has(row.eventId)) continue
    map.set(row.eventId, row.id)
  }
  return map
}

export const listEventImages = async (eventId: string) => {
  const db = getDb()
  return db.select().from(eventImages).where(eq(eventImages.eventId, eventId)).orderBy(asc(eventImages.position))
}

export const attachEventImage = async (input: {
  actor: PortalAccount
  eventId: string
  bytes: Uint8Array
  alt?: string
}) => {
  if (!isCentreAdmin(input.actor.role)) throw new Error("Event not found")
  if (input.bytes.byteLength <= 0 || input.bytes.byteLength > MAX_BYTES) {
    throw new Error("Each image must be 5 MB or smaller")
  }
  if (!isAllowedListingImage(input.bytes)) throw new Error("Use a JPEG, PNG, WebP, or HEIC image")
  const db = getDb()
  const [event] = await db.select().from(events).where(eq(events.id, input.eventId))
  if (!event) throw new Error("Event not found")
  const existing = await listEventImages(input.eventId)
  if (existing.length >= 3) throw new Error("An event can have at most 3 images")
  const [created] = await db
    .insert(eventImages)
    .values({
      eventId: input.eventId,
      position: existing.length,
      alt: input.alt?.trim() || event.title,
      status: "processing",
    })
    .returning()
  await getObjectStore().put(eventKey(created.id, "original"), input.bytes, "application/octet-stream")
  await enqueueJob({
    jobType: "process_event_image",
    idempotencyKey: `event.image:${created.id}`,
    payload: { imageId: created.id },
  })
  await processEventImage(created.id)
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "event.image_attached",
    entityType: "event",
    entityId: input.eventId,
    newValue: { imageId: created.id },
  })
  return created
}

export const reorderEventImages = async (actor: PortalAccount, eventId: string, imageIds: string[]) => {
  if (!isCentreAdmin(actor.role)) throw new Error("Event not found")
  const db = getDb()
  for (const [position, id] of imageIds.entries()) {
    await db
      .update(eventImages)
      .set({ position, updatedAt: new Date() })
      .where(and(eq(eventImages.id, id), eq(eventImages.eventId, eventId)))
  }
  return listEventImages(eventId)
}

export const removeEventImage = async (actor: PortalAccount, imageId: string) => {
  if (!isCentreAdmin(actor.role)) throw new Error("Event not found")
  const db = getDb()
  const [row] = await db.select().from(eventImages).where(eq(eventImages.id, imageId))
  if (!row) throw new Error("Event not found")
  const store = getObjectStore()
  await store.delete(eventKey(imageId, "original"))
  await store.delete(eventKey(imageId, "1600"))
  await store.delete(eventKey(imageId, "480"))
  await db.delete(eventImages).where(eq(eventImages.id, imageId))
  const remaining = await listEventImages(row.eventId)
  for (const [position, image] of remaining.entries()) {
    await db.update(eventImages).set({ position, updatedAt: new Date() }).where(eq(eventImages.id, image.id))
  }
  return { ok: true }
}

export const readEventImage = async (imageId: string, size: "1600" | "480") => {
  const db = getDb()
  const [row] = await db.select().from(eventImages).where(eq(eventImages.id, imageId))
  if (!row || row.status !== "ready") return null
  const bytes = await getObjectStore().get(eventKey(imageId, size))
  return bytes ? { bytes, alt: row.alt } : null
}

export const attachOpportunityImage = async (input: {
  actor: PortalAccount
  opportunityId: string
  bytes: Uint8Array
}) => {
  if (!isCentreAdmin(input.actor.role) && input.actor.role !== "employer") {
    throw new Error("Opportunity not found")
  }
  if (input.bytes.byteLength <= 0 || input.bytes.byteLength > MAX_BYTES) {
    throw new Error("Each image must be 5 MB or smaller")
  }
  if (!isAllowedListingImage(input.bytes)) throw new Error("Use a JPEG, PNG, WebP, or HEIC image")
  const db = getDb()
  const [listing] = await db.select().from(opportunities).where(eq(opportunities.id, input.opportunityId))
  if (!listing) throw new Error("Opportunity not found")
  if (!isCentreAdmin(input.actor.role) && listing.organisationId !== input.actor.organisationId) {
    throw new Error("Opportunity not found")
  }
  await getObjectStore().put(opportunityKey(input.opportunityId, "original"), input.bytes, "application/octet-stream")
  await db
    .update(opportunities)
    .set({ imageStatus: "processing", imageUpdatedAt: new Date(), updatedAt: new Date() })
    .where(eq(opportunities.id, input.opportunityId))
  await enqueueJob({
    jobType: "process_opportunity_image",
    idempotencyKey: `opportunity.image:${input.opportunityId}:${Date.now()}`,
    payload: { opportunityId: input.opportunityId },
  })
  await processOpportunityImage(input.opportunityId)
  return { ok: true }
}

export const readOpportunityImage = async (opportunityId: string, size: "1600" | "480") => {
  const db = getDb()
  const [row] = await db.select().from(opportunities).where(eq(opportunities.id, opportunityId))
  if (!row || row.imageStatus !== "ready") return null
  const bytes = await getObjectStore().get(opportunityKey(opportunityId, size))
  return bytes ? { bytes } : null
}
