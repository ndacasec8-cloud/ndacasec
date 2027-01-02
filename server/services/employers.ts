import { randomUUID } from "node:crypto"
import { and, asc, desc, eq, ilike, isNotNull, or, sql } from "drizzle-orm"
import { hashPassword } from "better-auth/crypto"
import { validatePassword } from "@/server/auth/password-policy"
import { getDb } from "@/server/db/client"
import { withinDays } from "@/server/db/day-range"
import {
  accounts,
  applications,
  authAccounts,
  documents,
  employerProfiles,
  opportunities,
  organisationDocuments,
  organisations,
  users,
} from "@/server/db/schema"
import { sendableReason } from "@/server/review/reason"
import { assertDecision, employerDecisions, type EmployerDecision } from "@/server/review/transitions"
import { writeAudit } from "@/server/services/audit"
import { notifyAdministrators, notifyRecipient } from "@/server/services/notifications"
import { getSetting } from "@/server/services/settings"
import type { PortalAccount } from "@/server/services/accounts"
import { EMPLOYER_PACK } from "@/server/services/document-packs"
import { normaliseNgPhone } from "@/server/identity/phone"
import { isUuid } from "@/ui/query"

const REQUIRED_PACK = EMPLOYER_PACK
const REQUIRED_FIELDS = ["name", "cacNumber", "contactPerson", "phone", "industry", "address"] as const

const employerMissing = (data: {
  organisation: {
    name: string
    cacNumber: string | null
    contactPerson: string | null
    phone: string | null
    industry: string | null
    address: string | null
  }
  documents: { kind: string }[]
}) => {
  const missing: string[] = []
  for (const field of REQUIRED_FIELDS) {
    if (!data.organisation[field]) missing.push(field)
  }
  const kinds = new Set(data.documents.map((row) => row.kind))
  for (const kind of REQUIRED_PACK) {
    if (!kinds.has(kind)) missing.push(kind)
  }
  return missing
}

const listOrganisationDocuments = (organisationId: string) =>
  getDb()
    .select({
      id: organisationDocuments.id,
      kind: organisationDocuments.kind,
      documentId: organisationDocuments.documentId,
      filename: documents.originalFilename,
    })
    .from(organisationDocuments)
    .innerJoin(documents, eq(documents.id, organisationDocuments.documentId))
    .where(eq(organisationDocuments.organisationId, organisationId))

export const ensureEmployerOrganisation = async (account: PortalAccount) => {
  if (account.role !== "employer") {
    throw new Error("Organisation not found")
  }
  if (account.organisationId) {
    return getOrganisationForAccount(account)
  }
  const db = getDb()
  const [organisation] = await db
    .insert(organisations)
    .values({
      name: account.fullName,
      cacNumber: null,
      officialEmail: account.email,
      contactPerson: null,
      phone: account.phone,
      status: "incomplete",
    })
    .returning()
  await db
    .update(accounts)
    .set({ organisationId: organisation.id, updatedAt: new Date() })
    .where(eq(accounts.id, account.id))
  const [existingProfile] = await db
    .select({ id: employerProfiles.id })
    .from(employerProfiles)
    .where(eq(employerProfiles.accountId, account.id))
  if (!existingProfile) {
    await db.insert(employerProfiles).values({
      organisationId: organisation.id,
      accountId: account.id,
    })
  }
  return {
    organisation,
    documents: await listOrganisationDocuments(organisation.id),
  }
}

export const getOrganisationForAccount = async (account: PortalAccount) => {
  if (!account.organisationId) {
    throw new Error("Organisation not found")
  }
  const db = getDb()
  const [organisation] = await db
    .select()
    .from(organisations)
    .where(eq(organisations.id, account.organisationId))
  if (!organisation) {
    throw new Error("Organisation not found")
  }
  return { organisation, documents: await listOrganisationDocuments(organisation.id) }
}

export const updateOrganisationProfile = async (
  account: PortalAccount,
  input: {
    description?: string
    website?: string
    hiringContact?: string
    name?: string
    cacNumber?: string
    phone?: string
    industry?: string
    address?: string
    contactPerson?: string
    officialEmail?: string
  },
) => {
  const { organisation } = await getOrganisationForAccount(account)
  const db = getDb()
  const nextCac = input.cacNumber ? input.cacNumber.trim().toUpperCase() : organisation.cacNumber
  if (nextCac && nextCac !== organisation.cacNumber) {
    const [existingCac] = await db
      .select()
      .from(organisations)
      .where(eq(organisations.cacNumber, nextCac))
    if (existingCac && existingCac.id !== organisation.id && existingCac.status !== "rejected") {
      throw new Error("An organisation with this CAC number already exists")
    }
  }
  const material =
    (input.name && input.name !== organisation.name) ||
    (nextCac && nextCac !== organisation.cacNumber)
  const review = Boolean(await getSetting("materialIdentityReview"))
  await db
    .update(organisations)
    .set({
      description: input.description ?? organisation.description,
      website: input.website ?? organisation.website,
      hiringContact: input.hiringContact ?? organisation.hiringContact,
      name: input.name ?? organisation.name,
      cacNumber: nextCac,
      contactPerson: input.contactPerson?.trim() || organisation.contactPerson,
      officialEmail: input.officialEmail?.trim().toLowerCase() || organisation.officialEmail,
      phone: input.phone ? normaliseNgPhone(input.phone) : organisation.phone,
      industry: input.industry ?? organisation.industry,
      address: input.address ?? organisation.address,
      status:
        material && review && organisation.status === "approved"
          ? "pending_review"
          : organisation.status,
      updatedAt: new Date(),
    })
    .where(eq(organisations.id, organisation.id))
  await writeAudit({
    actorAccountId: account.id,
    actorUserId: account.userId,
    action: "employer.profile_updated",
    entityType: "organisation",
    entityId: organisation.id,
  })
  return getOrganisationForAccount(account)
}

export const attachOrganisationDocument = async (
  account: PortalAccount,
  documentId: string,
  kind: (typeof REQUIRED_PACK)[number],
) => {
  const { organisation } = await getOrganisationForAccount(account)
  const db = getDb()
  const [document] = await db.select().from(documents).where(eq(documents.id, documentId))
  if (!document || document.ownerAccountId !== account.id || document.status !== "ready") {
    throw new Error("Document not found")
  }
  await db.transaction(async (tx) => {
    await tx
      .delete(organisationDocuments)
      .where(
        and(
          eq(organisationDocuments.organisationId, organisation.id),
          eq(organisationDocuments.kind, kind),
        ),
      )
    await tx
      .insert(organisationDocuments)
      .values({ organisationId: organisation.id, documentId, kind })
  })
  await writeAudit({
    actorAccountId: account.id,
    actorUserId: account.userId,
    action: "employer.document_attached",
    entityType: "organisation",
    entityId: organisation.id,
    newValue: { kind },
  })
}

export const reviewEmployer = async (input: {
  organisationId: string
  decision: EmployerDecision
  reason?: string
  actor: PortalAccount
}) => {
  const reason = sendableReason(input.reason, input.decision !== "approved")
  const organisation = await getDb().transaction(async (tx) => {
    const [current] = isUuid(input.organisationId)
      ? await tx.select().from(organisations).where(eq(organisations.id, input.organisationId)).for("update")
      : []
    if (!current) {
      throw new Error("Organisation not found")
    }
    assertDecision(employerDecisions(current.status), input.decision)
    await tx
      .update(organisations)
      .set({ status: input.decision, updatedAt: new Date() })
      .where(eq(organisations.id, current.id))
    await writeAudit(
      {
        actorAccountId: input.actor.id,
        actorUserId: input.actor.userId,
        action: `employer.${input.decision}`,
        entityType: "organisation",
        entityId: current.id,
        previousValue: { status: current.status },
        newValue: { status: input.decision, reason },
      },
      tx,
    )
    return current
  })
  const members = await getDb()
    .select()
    .from(accounts)
    .where(eq(accounts.organisationId, organisation.id))
  const eventVersion = randomUUID()
  for (const member of members) {
    await notifyRecipient({
      recipientAccountId: member.id,
      recipientEmail: member.email,
      eventType: `employer.${input.decision}`,
      entityId: organisation.id,
      eventVersion,
      title: `Organisation ${input.decision}`,
      body: `Your organisation was ${input.decision}.${reason ? ` Reason: ${reason}` : ""}`,
      href: "/employer",
      sendEmail: true,
    })
  }
}

export const isApprovedOrganisation = async (organisationId: string | null) => {
  if (!organisationId) return false
  const [organisation] = await getDb()
    .select({ status: organisations.status })
    .from(organisations)
    .where(eq(organisations.id, organisationId))
  return organisation?.status === "approved"
}

export const getEmployerForReview = async (organisationId: string) => {
  const db = getDb()
  const [organisation] = isUuid(organisationId)
    ? await db.select().from(organisations).where(eq(organisations.id, organisationId))
    : []
  if (!organisation) {
    throw new Error("Organisation not found")
  }
  const [files, members, [{ listings }], [{ applications: applicationCount }]] = await Promise.all([
    listOrganisationDocuments(organisation.id),
    db
      .select({ id: accounts.id, fullName: accounts.fullName, email: accounts.email, status: accounts.status })
      .from(accounts)
      .where(eq(accounts.organisationId, organisation.id))
      .orderBy(asc(accounts.createdAt)),
    db
      .select({ listings: sql<number>`count(*)` })
      .from(opportunities)
      .where(eq(opportunities.organisationId, organisation.id)),
    db
      .select({ applications: sql<number>`count(*)` })
      .from(applications)
      .innerJoin(opportunities, eq(opportunities.id, applications.opportunityId))
      .where(eq(opportunities.organisationId, organisation.id)),
  ])
  const kinds = new Set(files.map((file) => file.kind))
  return {
    organisation,
    documents: files,
    missingDocuments: REQUIRED_PACK.filter((kind) => !kinds.has(kind)),
    members,
    listings: Number(listings),
    applications: Number(applicationCount),
  }
}

export const listEmployerIndustries = async () => {
  const rows = await getDb()
    .selectDistinct({ industry: organisations.industry })
    .from(organisations)
    .where(isNotNull(organisations.industry))
    .orderBy(asc(organisations.industry))
  return rows.flatMap((row) => row.industry || [])
}

export const searchEmployers = async (input: {
  query?: string
  status?: string
  verification?: string
  industry?: string
  sector?: string
  from?: string
  to?: string
  page?: number
  pageSize?: number
}) => {
  const db = getDb()
  const page = Math.max(1, input.page ?? 1)
  const pageSize = Math.min(50, Math.max(1, input.pageSize ?? 20))
  const term = `%${input.query}%`
  const sector = input.sector || input.industry
  const where = and(
    input.status ? eq(organisations.status, input.status) : undefined,
    input.verification ? eq(organisations.status, input.verification) : undefined,
    sector ? eq(organisations.industry, sector) : undefined,
    input.query
      ? or(
          ilike(organisations.name, term),
          ilike(organisations.cacNumber, term),
          ilike(organisations.officialEmail, term),
        )
      : undefined,
    ...withinDays(organisations.createdAt, input.from, input.to),
  )
  const rows = await db
    .select()
    .from(organisations)
    .where(where)
    .orderBy(desc(sql`${organisations.status} = 'pending_review'`), desc(organisations.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize)
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(organisations)
    .where(where)
  return { rows, total: Number(count), page, pageSize }
}

export const getEmployerOnboarding = async (account: PortalAccount) => {
  const data = await ensureEmployerOrganisation(account)
  const missing = employerMissing(data)
  const total = REQUIRED_FIELDS.length + REQUIRED_PACK.length
  return {
    ...data,
    missing,
    completeness: Math.round(((total - missing.length) / total) * 100),
    checklist: [
      ...REQUIRED_FIELDS.map((key) => ({ key, done: !missing.includes(key) })),
      ...REQUIRED_PACK.map((key) => ({ key, done: !missing.includes(key) })),
    ],
  }
}

export const submitOrganisationForReview = async (account: PortalAccount) => {
  const data = await getEmployerOnboarding(account)
  if (data.missing.length > 0) {
    throw new Error("Complete the organisation profile and CAC pack before submitting")
  }
  if (data.organisation.status !== "incomplete" && data.organisation.status !== "rejected") {
    return data
  }
  const db = getDb()
  await db
    .update(organisations)
    .set({ status: "pending_review", updatedAt: new Date() })
    .where(eq(organisations.id, data.organisation.id))
  await writeAudit({
    actorAccountId: account.id,
    actorUserId: account.userId,
    action: "employer.submitted",
    entityType: "organisation",
    entityId: data.organisation.id,
  })
  const eventVersion = randomUUID()
  await notifyAdministrators({
    eventType: "admin.submission",
    entityId: data.organisation.id,
    eventVersion,
    title: "Employer submitted for approval",
    body: "An employer submitted organisation details and the CAC pack.",
    href: `/admin/employers/${data.organisation.id}`,
  })
  await notifyRecipient({
    recipientAccountId: account.id,
    recipientEmail: account.email,
    eventType: "admin.submission",
    entityId: data.organisation.id,
    eventVersion,
    title: "Pending approval",
    body: "Your organisation is pending centre approval. You cannot publish listings yet.",
    href: "/employer",
    sendEmail: true,
  })
  return getEmployerOnboarding(account)
}

export const assertEmployerCanPublish = async (account: PortalAccount) => {
  if (account.role !== "employer" || !account.organisationId) {
    throw new Error("Only approved employers can publish opportunities")
  }
  const db = getDb()
  const [organisation] = await db
    .select()
    .from(organisations)
    .where(eq(organisations.id, account.organisationId))
  if (!organisation || organisation.status !== "approved") {
    throw new Error("Only approved employers can publish opportunities")
  }
  return organisation
}

export const addOrganisationMember = async (input: {
  actor: PortalAccount
  email: string
  fullName: string
  password: string
}) => {
  if (!(await getSetting("employerTeamsEnabled"))) {
    throw new Error("Organisation teams are turned off")
  }
  const organisation = await assertEmployerCanPublish(input.actor)
  const policy = validatePassword(input.password, input.email)
  if (!policy.ok) throw new Error(policy.message)
  const db = getDb()
  const email = input.email.trim().toLowerCase()
  const passwordHash = await hashPassword(input.password)
  const [user] = await db
    .insert(users)
    .values({ name: input.fullName, email, emailVerified: true })
    .returning()
  await db.insert(authAccounts).values({
    userId: user.id,
    accountId: user.id,
    providerId: "credential",
    password: passwordHash,
  })
  const [account] = await db
    .insert(accounts)
    .values({
      userId: user.id,
      role: "employer",
      status: "active",
      fullName: input.fullName,
      email,
      organisationId: organisation.id,
    })
    .returning()
  await db.insert(employerProfiles).values({
    organisationId: organisation.id,
    accountId: account.id,
  })
  return account
}
