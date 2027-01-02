import { randomUUID } from "node:crypto"
import { and, asc, desc, eq, gt, ilike, or, sql } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import {
  accounts,
  applications,
  categories,
  opportunities,
  opportunityQuestions,
  organisations,
  traineeSeasons,
} from "@/server/db/schema"
import { sendableReason } from "@/server/review/reason"
import { assertDecision, opportunityDecisions, type OpportunityDecision } from "@/server/review/transitions"
import { writeAudit } from "@/server/services/audit"
import { notifyRecipient } from "@/server/services/notifications"
import { getSetting } from "@/server/services/settings"
import { assertEmployerCanPublish } from "@/server/services/employers"
import type { PortalAccount } from "@/server/services/accounts"
import { isCentreAdmin } from "@/server/auth/roles"
import { isUuid } from "@/ui/query"
import { isListingType } from "@/ui/listing-types"

export type OpportunityInput = {
  categorySlug: string
  title: string
  description: string
  requirements: string
  qualifications: string
  location: string
  applicationInstructions: string
  salaryText?: string
  deadline: string
  eligibility?: Record<string, unknown>
  questions?: {
    prompt: string
    questionType: string
    options?: string[]
    required?: boolean
  }[]
}

const QUESTION_TYPES = new Set([
  "text",
  "long_text",
  "dropdown",
  "yes_no",
  "multiple_choice",
  "file",
])

const assertCategory = async (slug: string) => {
  const db = getDb()
  const [category] = await db
    .select()
    .from(categories)
    .where(and(eq(categories.kind, "opportunity"), eq(categories.slug, slug), eq(categories.active, true)))
  if (!category) {
    throw new Error("Category is not in the school list")
  }
}

const saveQuestions = async (
  opportunityId: string,
  questions: OpportunityInput["questions"] = [],
) => {
  const db = getDb()
  await db.delete(opportunityQuestions).where(eq(opportunityQuestions.opportunityId, opportunityId))
  for (const question of questions) {
    if (!QUESTION_TYPES.has(question.questionType)) {
      throw new Error("Question type is not allowed")
    }
    await db.insert(opportunityQuestions).values({
      opportunityId,
      prompt: question.prompt,
      questionType: question.questionType,
      options: question.options ?? [],
      required: question.required ?? true,
    })
  }
}

export const createOpportunity = async (
  actor: PortalAccount,
  input: OpportunityInput,
  centreOwned = false,
) => {
  if (!centreOwned) {
    await assertEmployerCanPublish(actor)
  }
  if (!isListingType(input.categorySlug)) throw new Error("Choose one of the six opportunity types")
  await assertCategory(input.categorySlug)
  const deadline = new Date(input.deadline)
  if (Number.isNaN(deadline.getTime()) || deadline.getTime() <= Date.now()) {
    throw new Error("Deadline must be in the future")
  }
  const db = getDb()
  const [created] = await db
    .insert(opportunities)
    .values({
      organisationId: centreOwned ? null : actor.organisationId,
      createdBy: actor.id,
      centreOwned,
      categorySlug: input.categorySlug,
      listingType: input.categorySlug,
      title: input.title,
      description: input.description,
      requirements: input.requirements,
      qualifications: input.qualifications,
      location: input.location,
      applicationInstructions: input.applicationInstructions,
      salaryText: input.salaryText ?? null,
      deadline,
      eligibility: input.eligibility ?? {},
      status: "draft",
    })
    .returning()
  await saveQuestions(created.id, input.questions)
  await writeAudit({
    actorAccountId: actor.id,
    actorUserId: actor.userId,
    action: "opportunity.created",
    entityType: "opportunity",
    entityId: created.id,
  })
  return created
}

export const updateOpportunity = async (
  actor: PortalAccount,
  opportunityId: string,
  input: OpportunityInput,
) => {
  const db = getDb()
  const [listing] = isUuid(opportunityId)
    ? await db.select().from(opportunities).where(eq(opportunities.id, opportunityId))
    : []
  if (!listing) throw new Error("Opportunity not found")
  if (listing.centreOwned) {
    if (!isCentreAdmin(actor.role)) throw new Error("Opportunity not found")
  } else if (!isCentreAdmin(actor.role)) {
    await assertEmployerCanPublish(actor)
    if (listing.organisationId !== actor.organisationId) {
      throw new Error("Opportunity not found")
    }
  }
  if (!isListingType(input.categorySlug)) throw new Error("Choose one of the six opportunity types")
  await assertCategory(input.categorySlug)
  const deadline = new Date(input.deadline)
  if (Number.isNaN(deadline.getTime()) || deadline.getTime() <= Date.now()) {
    throw new Error("Deadline must be in the future")
  }
  const [updated] = await db
    .update(opportunities)
    .set({
      categorySlug: input.categorySlug,
      listingType: input.categorySlug,
      title: input.title,
      description: input.description,
      requirements: input.requirements,
      qualifications: input.qualifications,
      location: input.location,
      applicationInstructions: input.applicationInstructions,
      salaryText: input.salaryText ?? null,
      deadline,
      eligibility: input.eligibility ?? {},
      updatedAt: new Date(),
    })
    .where(eq(opportunities.id, listing.id))
    .returning()
  await saveQuestions(listing.id, input.questions)
  await writeAudit({
    actorAccountId: actor.id,
    actorUserId: actor.userId,
    action: "opportunity.updated",
    entityType: "opportunity",
    entityId: listing.id,
    previousValue: {
      title: listing.title,
      categorySlug: listing.categorySlug,
      deadline: listing.deadline.toISOString(),
    },
    newValue: {
      title: updated.title,
      categorySlug: updated.categorySlug,
      deadline: updated.deadline.toISOString(),
    },
  })
  return updated
}

export const submitOpportunity = async (actor: PortalAccount, opportunityId: string) => {
  const db = getDb()
  const [listing] = await db.select().from(opportunities).where(eq(opportunities.id, opportunityId))
  if (!listing) throw new Error("Opportunity not found")
  if (!listing.centreOwned) {
    await assertEmployerCanPublish(actor)
    if (listing.organisationId !== actor.organisationId) {
      throw new Error("Opportunity not found")
    }
  } else if (actor.role !== "casec_admin" && actor.role !== "system_admin") {
    throw new Error("Opportunity not found")
  }
  if (listing.deadline.getTime() <= Date.now()) {
    throw new Error("Deadline must be in the future")
  }
  const mode = String(await getSetting("opportunityApprovalMode"))
  const nextStatus =
    listing.centreOwned || mode === "auto_approve" ? "approved" : "pending_review"
  await db
    .update(opportunities)
    .set({ status: nextStatus, updatedAt: new Date() })
    .where(eq(opportunities.id, listing.id))
  await writeAudit({
    actorAccountId: actor.id,
    actorUserId: actor.userId,
    action: "opportunity.submitted",
    entityType: "opportunity",
    entityId: listing.id,
    newValue: { status: nextStatus },
  })
  return { ...listing, status: nextStatus }
}

export const reviewOpportunity = async (input: {
  opportunityId: string
  decision: OpportunityDecision
  reason?: string
  actor: PortalAccount
}) => {
  const reason = sendableReason(input.reason, input.decision === "rejected")
  const listing = await getDb().transaction(async (tx) => {
    const [current] = isUuid(input.opportunityId)
      ? await tx.select().from(opportunities).where(eq(opportunities.id, input.opportunityId)).for("update")
      : []
    if (!current) throw new Error("Opportunity not found")
    assertDecision(opportunityDecisions(current.status), input.decision)
    if (input.decision === "approved" && current.deadline.getTime() <= Date.now()) {
      throw new Error("The deadline has passed, so this opportunity cannot be published")
    }
    await tx
      .update(opportunities)
      .set({ status: input.decision, rejectionReason: reason, updatedAt: new Date() })
      .where(eq(opportunities.id, current.id))
    await writeAudit(
      {
        actorAccountId: input.actor.id,
        actorUserId: input.actor.userId,
        action: `opportunity.${input.decision}`,
        entityType: "opportunity",
        entityId: current.id,
        previousValue: { status: current.status },
        newValue: { status: input.decision, reason },
      },
      tx,
    )
    return current
  })
  if (!listing.organisationId) return
  const [organisation] = await getDb()
    .select()
    .from(organisations)
    .where(eq(organisations.id, listing.organisationId))
  if (!organisation) return
  await notifyRecipient({
    recipientAccountId: listing.createdBy,
    recipientEmail: organisation.officialEmail,
    eventType: `opportunity.${input.decision}`,
    entityId: listing.id,
    eventVersion: randomUUID(),
    title: `Opportunity ${NOTICE_WORDS[input.decision]}`,
    body: `${listing.title} was ${NOTICE_WORDS[input.decision]}.${reason ? ` Reason: ${reason}` : ""}`,
    href: input.decision === "approved" ? `/opportunities/${listing.id}` : "/employer/opportunities",
    sendEmail: true,
  })
}

const NOTICE_WORDS: Record<OpportunityDecision, string> = {
  approved: "approved",
  rejected: "rejected",
  paused: "paused",
  closed: "unpublished",
}

export const withdrawOpportunity = async (actor: PortalAccount, opportunityId: string) => {
  const db = getDb()
  const [listing] = await db.select().from(opportunities).where(eq(opportunities.id, opportunityId))
  if (!listing || listing.organisationId !== actor.organisationId) {
    throw new Error("Opportunity not found")
  }
  await db
    .update(opportunities)
    .set({ status: "withdrawn", updatedAt: new Date() })
    .where(eq(opportunities.id, listing.id))
  await writeAudit({
    actorAccountId: actor.id,
    actorUserId: actor.userId,
    action: "opportunity.withdrawn",
    entityType: "opportunity",
    entityId: listing.id,
  })
}

export const expireOpportunities = async () => {
  const db = getDb()
  const expired = await db
    .update(opportunities)
    .set({ status: "expired", updatedAt: new Date() })
    .where(and(eq(opportunities.status, "approved"), sql`${opportunities.deadline} <= now()`))
    .returning({ id: opportunities.id })
  for (const listing of expired) {
    await writeAudit({
      missingActor: "system",
      action: "opportunity.expired",
      entityType: "opportunity",
      entityId: listing.id,
      previousValue: { status: "approved" },
      newValue: { status: "expired" },
    })
  }
  return expired.length
}

export const listPublicOpportunities = async (input: {
  query?: string
  category?: string
  location?: string
  organisation?: string
  sort?: "deadline" | "title" | "newest"
  type?: string
  page?: number
  pageSize?: number
}) => {
  await expireOpportunities()
  const db = getDb()
  const page = Math.max(1, input.page ?? 1)
  const pageSize = Math.min(50, Math.max(1, input.pageSize ?? 10))
  const filters = [eq(opportunities.status, "approved"), gt(opportunities.deadline, new Date())]
  if (input.category) filters.push(eq(opportunities.listingType, input.category))
  if (input.type) filters.push(eq(opportunities.listingType, input.type))
  if (input.location) filters.push(ilike(opportunities.location, `%${input.location}%`))
  if (input.query) {
    filters.push(
      or(
        ilike(opportunities.title, `%${input.query}%`),
        ilike(opportunities.description, `%${input.query}%`),
      )!,
    )
  }
  const order =
    input.sort === "title"
      ? asc(opportunities.title)
      : input.sort === "newest"
        ? desc(opportunities.createdAt)
        : asc(opportunities.deadline)
  const rows = await db
    .select({
      id: opportunities.id,
      title: opportunities.title,
      location: opportunities.location,
      categorySlug: opportunities.categorySlug,
      listingType: opportunities.listingType,
      description: opportunities.description,
      eligibility: opportunities.eligibility,
      imageStatus: opportunities.imageStatus,
      imageUpdatedAt: opportunities.imageUpdatedAt,
      externalApplyUrl: opportunities.externalApplyUrl,
      status: opportunities.status,
      deadline: opportunities.deadline,
      organisationId: opportunities.organisationId,
      organisationName: organisations.name,
      centreOwned: opportunities.centreOwned,
      salaryText: opportunities.salaryText,
      createdAt: opportunities.createdAt,
    })
    .from(opportunities)
    .leftJoin(organisations, eq(organisations.id, opportunities.organisationId))
    .where(and(...filters))
    .orderBy(order)
    .limit(pageSize)
    .offset((page - 1) * pageSize)
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(opportunities)
    .where(and(...filters))
  return { rows, total: Number(count), page, pageSize }
}

export const getPublicOpportunity = async (id: string) => {
  await expireOpportunities()
  const db = getDb()
  const [listing] = await db.select().from(opportunities).where(eq(opportunities.id, id))
  if (!listing || listing.status !== "approved" || listing.deadline.getTime() <= Date.now()) {
    throw new Error("Opportunity not found")
  }
  const questions = await db
    .select()
    .from(opportunityQuestions)
    .where(eq(opportunityQuestions.opportunityId, id))
  const [organisation] = listing.organisationId
    ? await db.select().from(organisations).where(eq(organisations.id, listing.organisationId))
    : [null]
  return { listing, questions, organisation }
}

export const checkEligibility = (
  eligibility: Record<string, unknown>,
  profile: {
    faculty?: string | null
    department?: string | null
    level?: string | null
    cgpa?: string | null
    graduationYear?: number | null
  },
) => {
  const reasons: string[] = []
  const faculties = eligibility.faculties as string[] | undefined
  if (faculties?.length && profile.faculty && !faculties.includes(profile.faculty)) {
    reasons.push("Faculty is not eligible")
  }
  const departments = eligibility.departments as string[] | undefined
  if (departments?.length && profile.department && !departments.includes(profile.department)) {
    reasons.push("Department is not eligible")
  }
  const levels = eligibility.levels as string[] | undefined
  if (levels?.length && profile.level && !levels.includes(profile.level)) {
    reasons.push("Level is not eligible")
  }
  if (eligibility.minCgpa != null && profile.cgpa != null) {
    if (Number(profile.cgpa) < Number(eligibility.minCgpa)) {
      reasons.push("CGPA is below the minimum")
    }
  }
  if (eligibility.graduationYear != null && profile.graduationYear != null) {
    if (profile.graduationYear !== Number(eligibility.graduationYear)) {
      reasons.push("Graduation year is not eligible")
    }
  }
  return { eligible: reasons.length === 0, reasons }
}

export const listAdminOpportunities = async (status?: string) => {
  const db = getDb()
  return db
    .select()
    .from(opportunities)
    .where(status ? eq(opportunities.status, status) : undefined)
    .orderBy(desc(opportunities.createdAt))
}

export const searchAdminOpportunities = async (input: {
  query?: string
  status?: string
  category?: string
  employer?: string
  location?: string
  deadlineFrom?: string
  deadlineTo?: string
  page?: number
  pageSize?: number
}) => {
  await expireOpportunities()
  const db = getDb()
  const page = Math.max(1, input.page ?? 1)
  const pageSize = Math.min(50, Math.max(1, input.pageSize ?? 20))
  const term = `%${input.query}%`
  const employerTerm = `%${input.employer}%`
  const locationTerm = `%${input.location}%`
  const deadlineFrom = input.deadlineFrom ? new Date(input.deadlineFrom) : null
  const deadlineTo = input.deadlineTo ? new Date(input.deadlineTo) : null
  const where = and(
    input.status ? eq(opportunities.status, input.status) : undefined,
    input.category ? eq(opportunities.listingType, input.category) : undefined,
    input.employer ? ilike(organisations.name, employerTerm) : undefined,
    input.location ? ilike(opportunities.location, locationTerm) : undefined,
    deadlineFrom && !Number.isNaN(deadlineFrom.getTime()) ? sql`${opportunities.deadline} >= ${deadlineFrom}` : undefined,
    deadlineTo && !Number.isNaN(deadlineTo.getTime()) ? sql`${opportunities.deadline} <= ${deadlineTo}` : undefined,
    input.query
      ? or(ilike(opportunities.title, term), ilike(organisations.name, term), ilike(opportunities.location, term))
      : undefined,
  )
  const rows = await db
    .select({
      id: opportunities.id,
      title: opportunities.title,
      status: opportunities.status,
      deadline: opportunities.deadline,
      organisationName: organisations.name,
    })
    .from(opportunities)
    .leftJoin(organisations, eq(organisations.id, opportunities.organisationId))
    .where(where)
    .orderBy(desc(sql`${opportunities.status} = 'pending_review'`), desc(opportunities.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize)
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(opportunities)
    .leftJoin(organisations, eq(organisations.id, opportunities.organisationId))
    .where(where)
  return { rows, total: Number(count), page, pageSize }
}

export const getOpportunityForReview = async (opportunityId: string) => {
  await expireOpportunities()
  const db = getDb()
  const [row] = isUuid(opportunityId)
    ? await db
        .select({
          listing: opportunities,
          organisation: { id: organisations.id, name: organisations.name, status: organisations.status },
          createdBy: accounts.fullName,
          category: categories.name,
        })
        .from(opportunities)
        .innerJoin(accounts, eq(accounts.id, opportunities.createdBy))
        .leftJoin(organisations, eq(organisations.id, opportunities.organisationId))
        .leftJoin(
          categories,
          and(eq(categories.kind, "opportunity"), eq(categories.slug, opportunities.categorySlug)),
        )
        .where(eq(opportunities.id, opportunityId))
    : []
  if (!row) throw new Error("Opportunity not found")
  const [questions, [{ count }]] = await Promise.all([
    db.select().from(opportunityQuestions).where(eq(opportunityQuestions.opportunityId, row.listing.id)),
    db
      .select({ count: sql<number>`count(*)` })
      .from(applications)
      .where(eq(applications.opportunityId, row.listing.id)),
  ])
  const [season] = row.listing.seasonId
    ? await db.select({ id: traineeSeasons.id, name: traineeSeasons.name }).from(traineeSeasons).where(eq(traineeSeasons.id, row.listing.seasonId))
    : []
  return { ...row, questions, applications: Number(count), season: season ?? null }
}

export const listOwnOpportunities = async (account: PortalAccount) => {
  if (!account.organisationId) {
    return []
  }
  const db = getDb()
  return db
    .select()
    .from(opportunities)
    .where(eq(opportunities.organisationId, account.organisationId))
    .orderBy(desc(opportunities.createdAt))
}

const CATEGORY_KINDS = new Set(["opportunity", "resource", "event"])

export const listActiveOpportunityCategories = async () => {
  const db = getDb()
  return db
    .select()
    .from(categories)
    .where(and(eq(categories.kind, "opportunity"), eq(categories.active, true)))
    .orderBy(asc(categories.name))
}

export const listActiveCategories = async (kind: "opportunity" | "resource" | "event") => {
  const db = getDb()
  return db
    .select()
    .from(categories)
    .where(and(eq(categories.kind, kind), eq(categories.active, true)))
    .orderBy(asc(categories.name))
}

export const manageCategories = {
  list: async (kind?: "opportunity" | "resource" | "event") => {
    const db = getDb()
    if (kind) {
      return db.select().from(categories).where(eq(categories.kind, kind)).orderBy(asc(categories.name))
    }
    return db.select().from(categories).orderBy(asc(categories.kind), asc(categories.name))
  },
  add: async (
    name: string,
    slug: string,
    actor: PortalAccount,
    kind: "opportunity" | "resource" | "event" = "opportunity",
  ) => {
    if (!CATEGORY_KINDS.has(kind)) throw new Error("Category kind is invalid")
    const db = getDb()
    const [created] = await db.insert(categories).values({ kind, name, slug }).returning()
    await writeAudit({
      actorAccountId: actor.id,
      actorUserId: actor.userId,
      action: "category.created",
      entityType: "category",
      entityId: slug,
      newValue: { kind },
    })
    return created
  },
  update: async (input: { id: string; name?: string; active?: boolean; actor: PortalAccount }) => {
    const db = getDb()
    const [current] = await db.select().from(categories).where(eq(categories.id, input.id))
    if (!current) throw new Error("Category not found")
    const name = input.name?.trim()
    if (input.name !== undefined && !name) throw new Error("Category name is required")
    const [updated] = await db
      .update(categories)
      .set({
        ...(name ? { name } : {}),
        ...(input.active === undefined ? {} : { active: input.active }),
        updatedAt: new Date(),
      })
      .where(eq(categories.id, current.id))
      .returning()
    await writeAudit({
      actorAccountId: input.actor.id,
      actorUserId: input.actor.userId,
      action: input.active === false ? "category.retired" : "category.updated",
      entityType: "category",
      entityId: current.slug,
      previousValue: { name: current.name, active: current.active },
      newValue: { name: updated.name, active: updated.active },
    })
    return updated
  },
}
