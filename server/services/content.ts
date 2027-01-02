import { and, desc, eq, gte, ilike, lt, or } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import { announcements, contentPages, documents, events, resources } from "@/server/db/schema"
import { getObjectStore } from "@/server/files"
import { writeAudit } from "@/server/services/audit"
import { requireModule } from "@/server/services/configuration"
import { notifyRecipient } from "@/server/services/notifications"
import type { PortalAccount } from "@/server/services/accounts"
import { isCentreAdmin } from "@/server/auth/roles"
import { accounts } from "@/server/db/schema"

const assertContentAdmin = (actor: PortalAccount) => {
  if (!isCentreAdmin(actor.role)) throw new Error("Content not found")
}

export const setEventStatus = async (input: {
  actor: PortalAccount
  id: string
  status: "draft" | "published" | "cancelled" | "archived"
}) => {
  await requireModule("events")
  assertContentAdmin(input.actor)
  const db = getDb()
  const [existing] = await db.select().from(events).where(eq(events.id, input.id))
  if (!existing) throw new Error("Content not found")
  const [updated] = await db
    .update(events)
    .set({ status: input.status, updatedAt: new Date() })
    .where(eq(events.id, input.id))
    .returning()
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "content.event_updated",
    entityType: "event",
    entityId: input.id,
    newValue: { status: input.status },
  })
  return updated
}

export const saveEvent = async (input: {
  actor: PortalAccount
  id?: string
  title: string
  description: string
  startsAt: string
  endsAt?: string
  location: string
  mode?: "in_person" | "online"
  meetingOrRegistrationUrl?: string
  categorySlug?: string
  organiser: string
  recordingUrl?: string
  summary?: string
  status: "draft" | "published" | "cancelled" | "archived"
}) => {
  await requireModule("events")
  assertContentAdmin(input.actor)
  if (!input.title.trim() || !input.description.trim() || !input.location.trim()) {
    throw new Error("Event details are required")
  }
  if (!input.organiser.trim()) throw new Error("Event organiser is required")
  if (!input.startsAt?.trim()) throw new Error("Event start time is required")
  const startsAt = new Date(input.startsAt)
  if (Number.isNaN(startsAt.getTime())) throw new Error("Event date is invalid")
  const endsAt = input.endsAt ? new Date(input.endsAt) : null
  if (endsAt && Number.isNaN(endsAt.getTime())) throw new Error("Event end time is invalid")
  const mode = input.mode === "online" ? "online" : "in_person"
  const db = getDb()
  if (input.id) {
    const [updated] = await db
      .update(events)
      .set({
        title: input.title.trim(),
        description: input.description.trim(),
        startsAt,
        endsAt,
        location: input.location.trim(),
        mode,
        meetingOrRegistrationUrl: input.meetingOrRegistrationUrl?.trim() || null,
        categorySlug: input.categorySlug?.trim() || null,
        organiser: input.organiser.trim(),
        recordingUrl: input.recordingUrl?.trim() || null,
        summary: input.summary?.trim() || null,
        status: input.status,
        updatedAt: new Date(),
      })
      .where(eq(events.id, input.id))
      .returning()
    await writeAudit({
      actorAccountId: input.actor.id,
      actorUserId: input.actor.userId,
      action: "content.event_updated",
      entityType: "event",
      entityId: input.id,
      newValue: { status: input.status },
    })
    return updated
  }
  const [created] = await db
    .insert(events)
    .values({
      title: input.title.trim(),
      description: input.description.trim(),
      startsAt,
      endsAt,
      location: input.location.trim(),
      mode,
      meetingOrRegistrationUrl: input.meetingOrRegistrationUrl?.trim() || null,
      categorySlug: input.categorySlug ?? null,
      organiser: input.organiser.trim(),
      recordingUrl: input.recordingUrl ?? null,
      summary: input.summary ?? null,
      status: input.status,
      createdBy: input.actor.id,
    })
    .returning()
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "content.event_created",
    entityType: "event",
    entityId: created.id,
  })
  return created
}

export const listPublicEvents = async () => {
  await requireModule("events")
  const db = getDb()
  const now = new Date()
  const upcoming = await db
    .select()
    .from(events)
    .where(and(eq(events.status, "published"), gte(events.startsAt, now)))
    .orderBy(events.startsAt)
  const past = await db
    .select()
    .from(events)
    .where(and(eq(events.status, "published"), lt(events.startsAt, now)))
    .orderBy(desc(events.startsAt))
  return { upcoming, past }
}

export const listAdminEvents = async (actor: PortalAccount) => {
  assertContentAdmin(actor)
  const db = getDb()
  return db.select().from(events).orderBy(desc(events.startsAt))
}

export const searchAdminEvents = async (
  actor: PortalAccount,
  input: { query?: string; status?: string; category?: string } = {},
) => {
  assertContentAdmin(actor)
  const db = getDb()
  const term = input.query?.trim() ? `%${input.query.trim()}%` : null
  return db
    .select()
    .from(events)
    .where(
      and(
        input.status ? eq(events.status, input.status) : undefined,
        input.category ? eq(events.categorySlug, input.category) : undefined,
        term
          ? or(
              ilike(events.title, term),
              ilike(events.description, term),
              ilike(events.location, term),
              ilike(events.organiser, term),
            )
          : undefined,
      ),
    )
    .orderBy(desc(events.startsAt))
}

export const getPublicEvent = async (id: string) => {
  await requireModule("events")
  const db = getDb()
  const [row] = await db.select().from(events).where(eq(events.id, id))
  if (!row || (row.status !== "published" && row.status !== "cancelled")) return null
  return row
}

export const setResourceStatus = async (input: {
  actor: PortalAccount
  id: string
  status: "draft" | "published" | "archived"
}) => {
  await requireModule("resources")
  assertContentAdmin(input.actor)
  const db = getDb()
  const [existing] = await db.select().from(resources).where(eq(resources.id, input.id))
  if (!existing) throw new Error("Resource not found")
  const [updated] = await db
    .update(resources)
    .set({ status: input.status, updatedAt: new Date() })
    .where(eq(resources.id, input.id))
    .returning()
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "content.resource_updated",
    entityType: "resource",
    entityId: input.id,
    newValue: { status: input.status },
  })
  return updated
}

export const saveResource = async (input: {
  actor: PortalAccount
  id?: string
  title: string
  description: string
  categorySlug?: string
  kind?: "document" | "video" | "link"
  thumbnailUrl?: string
  duration?: string
  speaker?: string
  externalUrl?: string
  documentId?: string
  status: "draft" | "published" | "archived"
}) => {
  await requireModule("resources")
  assertContentAdmin(input.actor)
  if (!input.title.trim() || !input.description.trim()) {
    throw new Error("Resource details are required")
  }
  const kind = input.kind === "video" || input.kind === "link" || input.kind === "document" ? input.kind : undefined
  if (kind === "video" && !input.externalUrl?.trim()) {
    throw new Error("A video URL is required")
  }
  if (kind === "link" && !input.externalUrl?.trim()) {
    throw new Error("An external link is required")
  }
  if (kind === "document" && !input.documentId && !input.id) {
    throw new Error("A file is required for document resources")
  }
  const db = getDb()
  if (input.documentId) {
    const [document] = await db.select().from(documents).where(eq(documents.id, input.documentId))
    if (
      !document ||
      document.ownerAccountId !== input.actor.id ||
      document.status !== "ready" ||
      document.purpose !== "career_resource"
    ) {
      throw new Error("Resource file not found")
    }
  }
  if (input.id) {
    const [existing] = await db.select().from(resources).where(eq(resources.id, input.id))
    if (!existing) throw new Error("Resource not found")
    const nextKind = kind ?? existing.kind ?? "document"
    const documentId =
      nextKind === "document"
        ? (input.documentId ?? existing.documentId)
        : input.documentId
          ? input.documentId
          : null
    const externalUrl =
      nextKind === "document"
        ? (input.externalUrl?.trim() || null)
        : (input.externalUrl?.trim() || existing.externalUrl)
    if (nextKind === "document" && !documentId) throw new Error("A file is required for document resources")
    if ((nextKind === "video" || nextKind === "link") && !externalUrl) {
      throw new Error(nextKind === "video" ? "A video URL is required" : "An external link is required")
    }
    const [updated] = await db
      .update(resources)
      .set({
        title: input.title.trim(),
        description: input.description.trim(),
        categorySlug: input.categorySlug?.trim() || null,
        kind: nextKind,
        thumbnailUrl:
          input.thumbnailUrl !== undefined ? input.thumbnailUrl.trim() || null : existing.thumbnailUrl,
        duration: input.duration !== undefined ? input.duration.trim() || null : existing.duration,
        speaker: input.speaker !== undefined ? input.speaker.trim() || null : existing.speaker,
        externalUrl,
        documentId,
        status: input.status,
        updatedAt: new Date(),
      })
      .where(eq(resources.id, input.id))
      .returning()
    await writeAudit({
      actorAccountId: input.actor.id,
      actorUserId: input.actor.userId,
      action: "content.resource_updated",
      entityType: "resource",
      entityId: input.id,
      newValue: { status: input.status },
    })
    return updated
  }
  if (!input.externalUrl && !input.documentId) {
    throw new Error("A file or external link is required")
  }
  const [created] = await db
    .insert(resources)
    .values({
      title: input.title.trim(),
      description: input.description.trim(),
      categorySlug: input.categorySlug?.trim() || null,
      kind:
        kind ??
        (input.externalUrl && /youtu|vimeo|\.mp4/i.test(input.externalUrl)
          ? "video"
          : input.documentId
            ? "document"
            : "link"),
      thumbnailUrl: input.thumbnailUrl?.trim() || null,
      duration: input.duration?.trim() || null,
      speaker: input.speaker?.trim() || null,
      externalUrl: input.externalUrl?.trim() || null,
      documentId: input.documentId ?? null,
      status: input.status,
      createdBy: input.actor.id,
    })
    .returning()
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "content.resource_published",
    entityType: "resource",
    entityId: created.id,
  })
  return created
}

export const listPublicResources = async () => {
  await requireModule("resources")
  const db = getDb()
  return db
    .select()
    .from(resources)
    .where(eq(resources.status, "published"))
    .orderBy(desc(resources.createdAt))
}

export const listAdminResources = async (actor: PortalAccount) => {
  await requireModule("resources")
  assertContentAdmin(actor)
  const db = getDb()
  return db
    .select({
      id: resources.id,
      title: resources.title,
      description: resources.description,
      categorySlug: resources.categorySlug,
      kind: resources.kind,
      thumbnailUrl: resources.thumbnailUrl,
      duration: resources.duration,
      speaker: resources.speaker,
      externalUrl: resources.externalUrl,
      documentId: resources.documentId,
      documentFilename: documents.originalFilename,
      status: resources.status,
      downloadCount: resources.downloadCount,
      createdBy: resources.createdBy,
      createdAt: resources.createdAt,
      updatedAt: resources.updatedAt,
    })
    .from(resources)
    .leftJoin(documents, eq(resources.documentId, documents.id))
    .orderBy(desc(resources.createdAt))
}

export const searchAdminResources = async (
  actor: PortalAccount,
  input: { query?: string; status?: string; category?: string } = {},
) => {
  await requireModule("resources")
  assertContentAdmin(actor)
  const db = getDb()
  const term = input.query?.trim() ? `%${input.query.trim()}%` : null
  return db
    .select({
      id: resources.id,
      title: resources.title,
      description: resources.description,
      categorySlug: resources.categorySlug,
      kind: resources.kind,
      thumbnailUrl: resources.thumbnailUrl,
      duration: resources.duration,
      speaker: resources.speaker,
      externalUrl: resources.externalUrl,
      documentId: resources.documentId,
      documentFilename: documents.originalFilename,
      status: resources.status,
      downloadCount: resources.downloadCount,
      createdBy: resources.createdBy,
      createdAt: resources.createdAt,
      updatedAt: resources.updatedAt,
    })
    .from(resources)
    .leftJoin(documents, eq(resources.documentId, documents.id))
    .where(
      and(
        input.status ? eq(resources.status, input.status) : undefined,
        input.category ? eq(resources.categorySlug, input.category) : undefined,
        term ? or(ilike(resources.title, term), ilike(resources.description, term)) : undefined,
      ),
    )
    .orderBy(desc(resources.createdAt))
}

export const openResourceFile = async (id: string) => {
  const row = await openResource(id)
  if (!row.documentId) throw new Error("Resource not found")
  const db = getDb()
  const [document] = await db.select().from(documents).where(eq(documents.id, row.documentId))
  if (!document || document.status !== "ready" || document.purpose !== "career_resource") {
    throw new Error("Resource not found")
  }
  const bytes = await getObjectStore().get(document.objectKey)
  if (!bytes) throw new Error("Resource not found")
  return { bytes, filename: document.originalFilename, contentType: document.contentType }
}

export const openResource = async (id: string) => {
  await requireModule("resources")
  const db = getDb()
  const [row] = await db.select().from(resources).where(eq(resources.id, id))
  if (!row || row.status !== "published") throw new Error("Resource not found")
  await db
    .update(resources)
    .set({ downloadCount: row.downloadCount + 1, updatedAt: new Date() })
    .where(eq(resources.id, id))
  return row
}

export const saveContentPage = async (input: {
  actor: PortalAccount
  id?: string
  slug: string
  title: string
  body: string
  status: "draft" | "published" | "archived"
}) => {
  assertContentAdmin(input.actor)
  if (!input.slug.trim() || !input.title.trim() || !input.body.trim()) {
    throw new Error("Page details are required")
  }
  if (!["draft", "published", "archived"].includes(input.status)) {
    throw new Error("Page status is invalid")
  }
  const db = getDb()
  if (input.id) {
    const [existing] = await db.select().from(contentPages).where(eq(contentPages.id, input.id))
    if (!existing) throw new Error("Page not found")
    const [updated] = await db
      .update(contentPages)
      .set({
        slug: input.slug.trim(),
        title: input.title.trim(),
        body: input.body.trim(),
        status: input.status,
        updatedBy: input.actor.id,
        updatedAt: new Date(),
      })
      .where(eq(contentPages.id, existing.id))
      .returning()
    await writeAudit({
      actorAccountId: input.actor.id,
      actorUserId: input.actor.userId,
      action: "content.page_updated",
      entityType: "content_page",
      entityId: existing.id,
      newValue: { status: input.status },
    })
    return updated
  }
  const [existing] = await db
    .select()
    .from(contentPages)
    .where(eq(contentPages.slug, input.slug.trim()))
  if (existing) {
    const [updated] = await db
      .update(contentPages)
      .set({
        title: input.title.trim(),
        body: input.body.trim(),
        status: input.status,
        updatedBy: input.actor.id,
        updatedAt: new Date(),
      })
      .where(eq(contentPages.id, existing.id))
      .returning()
    await writeAudit({
      actorAccountId: input.actor.id,
      actorUserId: input.actor.userId,
      action: "content.page_updated",
      entityType: "content_page",
      entityId: existing.id,
      newValue: { status: input.status },
    })
    return updated
  }
  const [created] = await db
    .insert(contentPages)
    .values({
      slug: input.slug.trim(),
      title: input.title.trim(),
      body: input.body.trim(),
      status: input.status,
      updatedBy: input.actor.id,
    })
    .returning()
  return created
}

export const getPublishedPage = async (slug: string) => {
  const db = getDb()
  const [page] = await db.select().from(contentPages).where(eq(contentPages.slug, slug))
  if (!page || page.status !== "published") return null
  return page
}

export const listAdminPages = async (actor: PortalAccount) => {
  assertContentAdmin(actor)
  const db = getDb()
  return db.select().from(contentPages).orderBy(desc(contentPages.updatedAt))
}

export const listPublishedPages = async () => {
  const db = getDb()
  return db
    .select({ slug: contentPages.slug, title: contentPages.title, updatedAt: contentPages.updatedAt })
    .from(contentPages)
    .where(eq(contentPages.status, "published"))
    .orderBy(contentPages.title)
}

const ANNOUNCEMENT_AUDIENCES = new Set(["public", "all", "student", "alumni", "employer", "counsellor"])

const notifyAnnouncement = async (announcement: { id: string; title: string; audience: string }) => {
  const db = getDb()
  const recipients = await db.select().from(accounts)
  for (const recipient of recipients) {
    if (recipient.status !== "active") continue
    if (announcement.audience !== "public" && announcement.audience !== "all" && recipient.role !== announcement.audience) {
      continue
    }
    await notifyRecipient({
      recipientAccountId: recipient.id,
      recipientEmail: recipient.email,
      eventType: "content.published",
      entityId: announcement.id,
      title: announcement.title,
      body: "A new announcement was published.",
      href: "/",
      sendEmail: false,
    })
  }
}

export const saveAnnouncement = async (input: {
  actor: PortalAccount
  id?: string
  title: string
  body: string
  audience: string
  linkUrl?: string
  status: "draft" | "published" | "archived"
}) => {
  assertContentAdmin(input.actor)
  if (!input.title.trim() || !input.body.trim()) {
    throw new Error("Announcement details are required")
  }
  if (!ANNOUNCEMENT_AUDIENCES.has(input.audience)) {
    throw new Error("Announcement audience is invalid")
  }
  const linkUrl = input.linkUrl?.trim() || null
  const db = getDb()
  if (input.id) {
    const [existing] = await db.select().from(announcements).where(eq(announcements.id, input.id))
    if (!existing) throw new Error("Announcement not found")
    const [updated] = await db
      .update(announcements)
      .set({
        title: input.title.trim(),
        body: input.body.trim(),
        audience: input.audience,
        linkUrl,
        status: input.status,
        updatedAt: new Date(),
      })
      .where(eq(announcements.id, input.id))
      .returning()
    await writeAudit({
      actorAccountId: input.actor.id,
      actorUserId: input.actor.userId,
      action: "content.announcement_updated",
      entityType: "announcement",
      entityId: input.id,
      newValue: { audience: input.audience, status: input.status },
    })
    if (input.status === "published" && existing.status !== "published") {
      await notifyAnnouncement(updated)
    }
    return updated
  }
  const [created] = await db
    .insert(announcements)
    .values({
      title: input.title.trim(),
      body: input.body.trim(),
      audience: input.audience,
      linkUrl,
      status: input.status,
      createdBy: input.actor.id,
    })
    .returning()
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "content.announcement_published",
    entityType: "announcement",
    entityId: created.id,
    newValue: { audience: input.audience, status: input.status },
  })
  if (input.status === "published") await notifyAnnouncement(created)
  return created
}

export const listAdminAnnouncements = async (actor: PortalAccount) => {
  assertContentAdmin(actor)
  const db = getDb()
  return db.select().from(announcements).orderBy(desc(announcements.createdAt))
}

export const searchAdminAnnouncements = async (
  actor: PortalAccount,
  input: { query?: string; status?: string; audience?: string } = {},
) => {
  assertContentAdmin(actor)
  const db = getDb()
  const term = input.query?.trim() ? `%${input.query.trim()}%` : null
  return db
    .select()
    .from(announcements)
    .where(
      and(
        input.status ? eq(announcements.status, input.status) : undefined,
        input.audience ? eq(announcements.audience, input.audience) : undefined,
        term ? or(ilike(announcements.title, term), ilike(announcements.body, term)) : undefined,
      ),
    )
    .orderBy(desc(announcements.createdAt))
}

export const listAnnouncements = async (audience?: string) => {
  const db = getDb()
  const rows = await db
    .select()
    .from(announcements)
    .where(eq(announcements.status, "published"))
    .orderBy(desc(announcements.createdAt))
  if (!audience) return rows.filter((row) => row.audience === "public" || row.audience === "all")
  if (audience === "public") return rows.filter((row) => row.audience === "public")
  return rows.filter((row) => row.audience === "all" || row.audience === audience)
}
