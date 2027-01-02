import { and, desc, eq, gt, ne } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import { applications, opportunities, recommendations } from "@/server/db/schema"
import { writeAudit } from "@/server/services/audit"
import { checkEligibility } from "@/server/services/opportunities"
import { getOwnProfile } from "@/server/services/profiles"
import type { PortalAccount } from "@/server/services/accounts"

const APPLICANT_ROLES = new Set(["student", "alumni"])

const assertApplicant = (account: PortalAccount) => {
  if (!APPLICANT_ROLES.has(account.role)) {
    throw new Error("Only students and alumni receive recommendations")
  }
}

const scoreListing = (
  listing: typeof opportunities.$inferSelect,
  profile: Awaited<ReturnType<typeof getOwnProfile>>,
) => {
  const reasons: string[] = []
  let score = 0
  if (listing.eligibility && typeof listing.eligibility === "object") {
    const eligibility = listing.eligibility as { departments?: string[]; faculties?: string[] }
    const facultyOk = !eligibility.faculties?.length || (profile.faculty != null && eligibility.faculties.includes(profile.faculty))
    const departmentOk = !eligibility.departments?.length || (profile.department != null && eligibility.departments.includes(profile.department))
    if (facultyOk && departmentOk && (profile.faculty || profile.department)) {
      reasons.push(`Matches ${[profile.faculty, profile.department].filter(Boolean).join(" · ")}`)
      score += 3
    }
  } else if (profile.department) {
    reasons.push(`Open to ${profile.department}`)
    score += 1
  }
  const haystack = `${listing.title} ${listing.description} ${listing.requirements}`.toLowerCase()
  for (const skill of profile.skills) {
    if (haystack.includes(skill.toLowerCase())) {
      reasons.push(`Matches skill ${skill}`)
      score += 2
    }
  }
  for (const interest of profile.interests) {
    if (haystack.includes(interest.toLowerCase())) {
      reasons.push(`Matches interest ${interest}`)
      score += 1
    }
  }
  if (reasons.length === 0) {
    reasons.push("Open listing that matches your eligibility")
    score += 1
  }
  return { score, reasons }
}

export const refreshRecommendations = async (account: PortalAccount) => {
  assertApplicant(account)
  const profile = await getOwnProfile(account)
  const db = getDb()
  const listings = await db
    .select()
    .from(opportunities)
    .where(and(eq(opportunities.status, "approved"), gt(opportunities.deadline, new Date())))
  const applied = await db
    .select()
    .from(applications)
    .where(
      and(eq(applications.applicantAccountId, account.id), ne(applications.status, "withdrawn")),
    )
  const appliedIds = new Set(applied.map((row) => row.opportunityId))
  const existing = await db
    .select()
    .from(recommendations)
    .where(eq(recommendations.accountId, account.id))
  const dismissedIds = new Set(
    existing.filter((row) => row.dismissed).map((row) => row.opportunityId),
  )

  for (const listing of listings) {
    if (appliedIds.has(listing.id) || dismissedIds.has(listing.id)) continue
    const eligibility = checkEligibility(listing.eligibility as Record<string, unknown>, profile)
    if (!eligibility.eligible) continue
    const scored = scoreListing(listing, profile)
    await db
      .insert(recommendations)
      .values({
        accountId: account.id,
        opportunityId: listing.id,
        score: scored.score,
        reasons: scored.reasons,
        dismissed: false,
      })
      .onConflictDoUpdate({
        target: [recommendations.accountId, recommendations.opportunityId],
        set: {
          score: scored.score,
          reasons: scored.reasons,
          updatedAt: new Date(),
        },
      })
  }
}

export const listRecommendations = async (account: PortalAccount) => {
  assertApplicant(account)
  await refreshRecommendations(account)
  const db = getDb()
  const rows = await db
    .select({
      id: recommendations.id,
      opportunityId: recommendations.opportunityId,
      score: recommendations.score,
      reasons: recommendations.reasons,
      dismissed: recommendations.dismissed,
      title: opportunities.title,
      location: opportunities.location,
      deadline: opportunities.deadline,
      status: opportunities.status,
      eligibility: opportunities.eligibility,
    })
    .from(recommendations)
    .innerJoin(opportunities, eq(opportunities.id, recommendations.opportunityId))
    .where(and(eq(recommendations.accountId, account.id), eq(recommendations.dismissed, false)))
    .orderBy(desc(recommendations.score), desc(recommendations.updatedAt))

  const profile = await getOwnProfile(account)
  const applied = await db
    .select()
    .from(applications)
    .where(
      and(eq(applications.applicantAccountId, account.id), ne(applications.status, "withdrawn")),
    )
  const appliedIds = new Set(applied.map((row) => row.opportunityId))
  return rows.filter((row) => {
    if (appliedIds.has(row.opportunityId)) return false
    if (row.status !== "approved" || row.deadline.getTime() <= Date.now()) return false
    return checkEligibility(row.eligibility as Record<string, unknown>, profile).eligible
  })
}

export const dismissRecommendation = async (account: PortalAccount, opportunityId: string) => {
  assertApplicant(account)
  const db = getDb()
  await db
    .insert(recommendations)
    .values({
      accountId: account.id,
      opportunityId,
      score: 0,
      reasons: [],
      dismissed: true,
    })
    .onConflictDoUpdate({
      target: [recommendations.accountId, recommendations.opportunityId],
      set: { dismissed: true, updatedAt: new Date() },
    })
  await writeAudit({
    actorAccountId: account.id,
    actorUserId: account.userId,
    action: "recommendation.dismissed",
    entityType: "opportunity",
    entityId: opportunityId,
  })
  return { ok: true }
}
