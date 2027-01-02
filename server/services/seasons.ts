import { and, desc, eq, ilike } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import {
  applications,
  opportunities,
  organisations,
  traineeSeasonEmployers,
  traineeSeasons,
} from "@/server/db/schema"
import { writeAudit } from "@/server/services/audit"
import { requireModule } from "@/server/services/configuration"
import { checkEligibility } from "@/server/services/opportunities"
import { getOwnProfile } from "@/server/services/profiles"
import type { PortalAccount } from "@/server/services/accounts"
import { isCentreAdmin } from "@/server/auth/roles"

export const createSeason = async (input: {
  actor: PortalAccount
  name: string
  startsAt: string
  endsAt: string
  eligibility?: Record<string, unknown>
  organisationIds?: string[]
}) => {
  await requireModule("traineeSeasons")
  if (!isCentreAdmin(input.actor.role)) throw new Error("Season not found")
  const startsAt = new Date(input.startsAt)
  const endsAt = new Date(input.endsAt)
  if (!input.name.trim() || Number.isNaN(startsAt.getTime()) || endsAt <= startsAt) {
    throw new Error("Season details are invalid")
  }
  const db = getDb()
  const [created] = await db
    .insert(traineeSeasons)
    .values({
      name: input.name.trim(),
      startsAt,
      endsAt,
      eligibility: input.eligibility ?? {},
      status: "open",
      createdBy: input.actor.id,
    })
    .returning()
  for (const organisationId of input.organisationIds ?? []) {
    await db.insert(traineeSeasonEmployers).values({
      seasonId: created.id,
      organisationId,
    })
  }
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "season.created",
    entityType: "trainee_season",
    entityId: created.id,
  })
  return created
}

export const updateSeason = async (input: {
  actor: PortalAccount
  seasonId: string
  name: string
  startsAt: string
  endsAt: string
  eligibility?: Record<string, unknown>
  organisationIds?: string[]
}) => {
  await requireModule("traineeSeasons")
  if (!isCentreAdmin(input.actor.role)) throw new Error("Season not found")
  const db = getDb()
  const [current] = await db.select().from(traineeSeasons).where(eq(traineeSeasons.id, input.seasonId))
  if (!current) throw new Error("Season not found")
  const startsAt = new Date(input.startsAt)
  const endsAt = new Date(input.endsAt)
  if (!input.name.trim() || Number.isNaN(startsAt.getTime()) || endsAt <= startsAt) {
    throw new Error("Season details are invalid")
  }
  const [updated] = await db
    .update(traineeSeasons)
    .set({
      name: input.name.trim(),
      startsAt,
      endsAt,
      eligibility: input.eligibility ?? {},
      updatedAt: new Date(),
    })
    .where(eq(traineeSeasons.id, current.id))
    .returning()
  if (input.organisationIds) {
    await db.delete(traineeSeasonEmployers).where(eq(traineeSeasonEmployers.seasonId, current.id))
    for (const organisationId of input.organisationIds) {
      await db.insert(traineeSeasonEmployers).values({
        seasonId: current.id,
        organisationId,
      })
    }
  }
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "season.updated",
    entityType: "trainee_season",
    entityId: current.id,
    previousValue: {
      name: current.name,
      startsAt: current.startsAt.toISOString(),
      endsAt: current.endsAt.toISOString(),
      status: current.status,
    },
    newValue: {
      name: updated.name,
      startsAt: updated.startsAt.toISOString(),
      endsAt: updated.endsAt.toISOString(),
      status: updated.status,
    },
  })
  return updated
}

export const attachOpportunityToSeason = async (input: {
  actor: PortalAccount
  seasonId: string
  opportunityId: string
}) => {
  await requireModule("traineeSeasons")
  const db = getDb()
  const [season] = await db.select().from(traineeSeasons).where(eq(traineeSeasons.id, input.seasonId))
  if (!season) throw new Error("Season not found")
  const [listing] = await db
    .select()
    .from(opportunities)
    .where(eq(opportunities.id, input.opportunityId))
  if (!listing) throw new Error("Opportunity not found")
  if (input.actor.role === "employer") {
    if (listing.organisationId !== input.actor.organisationId) {
      throw new Error("Opportunity not found")
    }
    const [member] = await db
      .select()
      .from(traineeSeasonEmployers)
      .where(
        and(
          eq(traineeSeasonEmployers.seasonId, season.id),
          eq(
            traineeSeasonEmployers.organisationId,
            input.actor.organisationId ?? "00000000-0000-4000-8000-000000000000",
          ),
        ),
      )
    if (!member) throw new Error("This employer is not in the season")
  } else if (!isCentreAdmin(input.actor.role)) {
    throw new Error("Season not found")
  }
  await db
    .update(opportunities)
    .set({ seasonId: season.id, updatedAt: new Date() })
    .where(eq(opportunities.id, listing.id))
  return { ok: true }
}

export const closeSeason = async (actor: PortalAccount, seasonId: string) => {
  await requireModule("traineeSeasons")
  if (!isCentreAdmin(actor.role)) throw new Error("Season not found")
  const db = getDb()
  await db
    .update(traineeSeasons)
    .set({ status: "closed", updatedAt: new Date() })
    .where(eq(traineeSeasons.id, seasonId))
  await writeAudit({
    actorAccountId: actor.id,
    actorUserId: actor.userId,
    action: "season.closed",
    entityType: "trainee_season",
    entityId: seasonId,
  })
  return { ok: true }
}

export const listOpenSeasons = async (account: PortalAccount) => {
  await requireModule("traineeSeasons")
  const db = getDb()
  const seasons = await db.select().from(traineeSeasons).where(eq(traineeSeasons.status, "open"))
  if (account.role !== "student" && account.role !== "alumni") return []
  const profile = await getOwnProfile(account)
  return seasons.filter((season) => {
    const eligibility = season.eligibility as Record<string, unknown>
    const roles = eligibility.roles as string[] | undefined
    if (roles?.length && !roles.includes(account.role)) return false
    return checkEligibility(eligibility, profile).eligible
  })
}

export const listAdminSeasons = async (
  account: PortalAccount,
  input: { query?: string; status?: string } = {},
) => {
  await requireModule("traineeSeasons")
  if (!isCentreAdmin(account.role)) throw new Error("Season not found")
  const db = getDb()
  const term = input.query?.trim() ? `%${input.query.trim()}%` : null
  const seasons = await db
    .select()
    .from(traineeSeasons)
    .where(
      and(
        input.status ? eq(traineeSeasons.status, input.status) : undefined,
        term ? ilike(traineeSeasons.name, term) : undefined,
      ),
    )
    .orderBy(desc(traineeSeasons.createdAt))
  if (seasons.length === 0) return []
  const links = await db.select().from(traineeSeasonEmployers)
  const employersBySeason = new Map<string, string[]>()
  for (const link of links) {
    const current = employersBySeason.get(link.seasonId) ?? []
    current.push(link.organisationId)
    employersBySeason.set(link.seasonId, current)
  }
  return seasons.map((season) => ({
    ...season,
    organisationIds: employersBySeason.get(season.id) ?? [],
  }))
}

export const listApprovedSeasonEmployers = async (account: PortalAccount) => {
  await requireModule("traineeSeasons")
  if (!isCentreAdmin(account.role)) throw new Error("Season not found")
  const db = getDb()
  return db
    .select({ id: organisations.id, name: organisations.name })
    .from(organisations)
    .where(eq(organisations.status, "approved"))
    .orderBy(organisations.name)
}

export const getAdminSeason = async (account: PortalAccount, seasonId: string) => {
  await requireModule("traineeSeasons")
  if (!isCentreAdmin(account.role)) throw new Error("Season not found")
  const db = getDb()
  const [season] = await db.select().from(traineeSeasons).where(eq(traineeSeasons.id, seasonId))
  if (!season) throw new Error("Season not found")
  const employers = await db
    .select({ id: organisations.id, name: organisations.name })
    .from(traineeSeasonEmployers)
    .innerJoin(organisations, eq(organisations.id, traineeSeasonEmployers.organisationId))
    .where(eq(traineeSeasonEmployers.seasonId, season.id))
    .orderBy(organisations.name)
  const listings = await db
    .select({
      id: opportunities.id,
      title: opportunities.title,
      status: opportunities.status,
      deadline: opportunities.deadline,
    })
    .from(opportunities)
    .where(eq(opportunities.seasonId, season.id))
    .orderBy(desc(opportunities.createdAt))
  return { season, employers, listings, report: await seasonReport(account, season.id) }
}

export const listSeasonOpportunities = async (seasonId: string, viewer: PortalAccount) => {
  await requireModule("traineeSeasons")
  const db = getDb()
  if (isCentreAdmin(viewer.role)) {
    return db.select().from(opportunities).where(eq(opportunities.seasonId, seasonId))
  }
  if (viewer.role !== "student" && viewer.role !== "alumni") {
    throw new Error("Season not found")
  }
  const open = await listOpenSeasons(viewer)
  if (!open.some((season) => season.id === seasonId)) throw new Error("Season not found")
  const rows = await db.select().from(opportunities).where(eq(opportunities.seasonId, seasonId))
  const now = Date.now()
  return rows.filter((row) => row.status === "approved" && row.deadline.getTime() > now)
}

export const assertSeasonAllowsApplication = async (
  account: PortalAccount,
  opportunityId: string,
) => {
  const db = getDb()
  const [listing] = await db.select().from(opportunities).where(eq(opportunities.id, opportunityId))
  if (!listing?.seasonId) return
  await requireModule("traineeSeasons")
  const [season] = await db
    .select()
    .from(traineeSeasons)
    .where(eq(traineeSeasons.id, listing.seasonId))
  if (!season || season.status !== "open" || season.endsAt.getTime() <= Date.now()) {
    throw new Error("This season is closed")
  }
  const profile = await getOwnProfile(account)
  const eligibility = season.eligibility as Record<string, unknown>
  const roles = eligibility.roles as string[] | undefined
  if (roles?.length && !roles.includes(account.role)) {
    throw new Error("You are ineligible: role is not eligible for this season")
  }
  const checked = checkEligibility(eligibility, profile)
  if (!checked.eligible) {
    throw new Error(`You are ineligible: ${checked.reasons.join("; ")}`)
  }
}

export const seasonReport = async (actor: PortalAccount, seasonId: string) => {
  await requireModule("traineeSeasons")
  if (!isCentreAdmin(actor.role)) throw new Error("Season not found")
  const db = getDb()
  const listings = await db
    .select()
    .from(opportunities)
    .where(eq(opportunities.seasonId, seasonId))
  const listingIds = listings.map((row) => row.id)
  const apps = await db.select().from(applications)
  const related = apps.filter((row) => listingIds.includes(row.opportunityId))
  return {
    opportunities: listings.length,
    applications: related.length,
    selected: related.filter((row) => row.status === "selected").length,
  }
}
