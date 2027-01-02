import { eq, inArray } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import { announcements, events, resources } from "@/server/db/schema"
import { writeAudit } from "@/server/services/audit"
import type { PortalAccount } from "@/server/services/accounts"
import { isCentreAdmin } from "@/server/auth/roles"
import {
  BASELINE_CV_TEMPLATES,
  BASELINE_EVENTS,
  BASELINE_RESOURCES,
  BASELINE_VIDEOS,
  RETIRED_SEED_TITLES,
} from "@/school/content/launch"

export {
  BASELINE_CV_TEMPLATES,
  BASELINE_EVENTS,
  BASELINE_RESOURCES,
  BASELINE_VIDEOS,
} from "@/school/content/launch"

const slug = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-|-$/g, "")

const eventStart = (date: string) => new Date(`${date}T00:00:00+01:00`)

export const seedLaunchContent = async (actor: PortalAccount) => {
  if (!isCentreAdmin(actor.role)) throw new Error("Content not found")
  const db = getDb()
  let created = 0
  let removed = 0

  if (RETIRED_SEED_TITLES.announcements.length) {
    const deleted = await db
      .delete(announcements)
      .where(inArray(announcements.title, RETIRED_SEED_TITLES.announcements))
      .returning({ id: announcements.id })
    removed += deleted.length
  }
  if (RETIRED_SEED_TITLES.events.length) {
    const deleted = await db
      .delete(events)
      .where(inArray(events.title, RETIRED_SEED_TITLES.events))
      .returning({ id: events.id })
    removed += deleted.length
  }
  if (RETIRED_SEED_TITLES.resources.length) {
    const deleted = await db
      .delete(resources)
      .where(inArray(resources.title, RETIRED_SEED_TITLES.resources))
      .returning({ id: resources.id })
    removed += deleted.length
  }

  for (const event of BASELINE_EVENTS) {
    const [existing] = await db.select().from(events).where(eq(events.title, event.title))
    if (existing) continue
    await db.insert(events).values({
      title: event.title,
      description: event.description,
      startsAt: eventStart(event.date),
      location: event.location,
      categorySlug: slug(event.category),
      organiser: event.organiser,
      recordingUrl: event.recordingUrl,
      summary: event.summary,
      status: "published",
      createdBy: actor.id,
    })
    created += 1
  }

  for (const resource of BASELINE_RESOURCES) {
    const [existing] = await db.select().from(resources).where(eq(resources.title, resource.title))
    if (existing) continue
    await db.insert(resources).values({
      title: resource.title,
      description: resource.description,
      categorySlug: slug(resource.category),
      kind: "document",
      status: "published",
      createdBy: actor.id,
    })
    created += 1
  }

  for (const video of BASELINE_VIDEOS) {
    const [existing] = await db.select().from(resources).where(eq(resources.title, video.title))
    if (existing) continue
    await db.insert(resources).values({
      title: video.title,
      description: video.description,
      categorySlug: slug(video.category),
      kind: "video",
      thumbnailUrl: video.thumbnailUrl,
      duration: video.duration,
      speaker: video.speaker,
      externalUrl: video.videoUrl,
      status: "published",
      createdBy: actor.id,
    })
    created += 1
  }

  for (const template of BASELINE_CV_TEMPLATES) {
    const [existing] = await db.select().from(resources).where(eq(resources.title, template.title))
    if (existing) continue
    await db.insert(resources).values({
      title: template.title,
      description: template.description,
      categorySlug: "cv-template",
      kind: "link",
      status: "published",
      createdBy: actor.id,
    })
    created += 1
  }

  await writeAudit({
    actorAccountId: actor.id,
    actorUserId: actor.userId,
    action: "content.launch_seeded",
    entityType: "content",
    entityId: actor.id,
    newValue: { created, removed },
  })
  return { created, removed }
}
