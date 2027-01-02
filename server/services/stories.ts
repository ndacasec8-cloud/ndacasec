import { desc, eq } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import {
  alumniProfiles,
  directoryEntries,
  organisations,
  outcomeSurveys,
  successStories,
} from "@/server/db/schema"
import { writeAudit } from "@/server/services/audit"
import type { PortalAccount } from "@/server/services/accounts"
import { isCentreAdmin } from "@/server/auth/roles"

export const alumniConnectStats = async () => {
  const db = getDb()
  const alumni = await db.select({ id: alumniProfiles.accountId }).from(alumniProfiles)
  const directory = await db.select().from(directoryEntries).where(eq(directoryEntries.optedIn, true))
  const employers = await db.select().from(organisations).where(eq(organisations.status, "approved"))
  const outcomes = await db.select().from(outcomeSurveys)
  const employed = outcomes.filter((row) => row.destination === "employed" || Boolean(row.submittedAt))
  return {
    alumni: alumni.length,
    directory: directory.length,
    employers: employers.length,
    employed: employed.length,
  }
}

const STORY_STATUSES = new Set(["draft", "published", "archived"])

const assertStoryAdmin = (actor: PortalAccount) => {
  if (!isCentreAdmin(actor.role)) throw new Error("Story not found")
}

const assertStoryFields = (input: {
  quote: string
  attribution: string
  consent: boolean
  status: "draft" | "published" | "archived"
}) => {
  if (!input.quote.trim() || !input.attribution.trim()) throw new Error("Story details are required")
  if (!STORY_STATUSES.has(input.status)) throw new Error("Story status is invalid")
  if (input.status === "published" && !input.consent) throw new Error("Consent is required to publish a story")
}

export const listPublishedStories = async () => {
  const db = getDb()
  return db
    .select()
    .from(successStories)
    .where(eq(successStories.status, "published"))
    .orderBy(desc(successStories.createdAt))
    .then((rows) => rows.filter((row) => row.consent))
}

export const listAdminStories = async (actor: PortalAccount) => {
  assertStoryAdmin(actor)
  const db = getDb()
  return db.select().from(successStories).orderBy(desc(successStories.createdAt))
}

export const saveSuccessStory = async (input: {
  actor: PortalAccount
  quote: string
  attribution: string
  consent: boolean
  status: "draft" | "published" | "archived"
}) => {
  assertStoryAdmin(input.actor)
  assertStoryFields(input)
  const db = getDb()
  const [created] = await db
    .insert(successStories)
    .values({
      quote: input.quote.trim(),
      attribution: input.attribution.trim(),
      consent: input.consent,
      status: input.status,
      createdBy: input.actor.id,
    })
    .returning()
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "content.story_saved",
    entityType: "success_story",
    entityId: created.id,
  })
  return created
}

export const updateSuccessStory = async (input: {
  actor: PortalAccount
  id: string
  quote?: string
  attribution?: string
  consent?: boolean
  status?: "draft" | "published" | "archived"
}) => {
  assertStoryAdmin(input.actor)
  if (!input.id.trim()) throw new Error("Story details are required")
  const db = getDb()
  const [existing] = await db.select().from(successStories).where(eq(successStories.id, input.id))
  if (!existing) throw new Error("Story not found")
  const quote = input.quote ?? existing.quote
  const attribution = input.attribution ?? existing.attribution
  const consent = input.consent ?? existing.consent
  const status = (input.status ?? existing.status) as "draft" | "published" | "archived"
  assertStoryFields({ quote, attribution, consent, status })
  const [updated] = await db
    .update(successStories)
    .set({
      quote: quote.trim(),
      attribution: attribution.trim(),
      consent,
      status,
      updatedAt: new Date(),
    })
    .where(eq(successStories.id, existing.id))
    .returning()
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: status === "archived" ? "content.story_archived" : "content.story_updated",
    entityType: "success_story",
    entityId: existing.id,
    newValue: { status, consent },
  })
  return updated
}
