import { and, desc, eq, ilike, or, sql } from "drizzle-orm"
import { hashPassword } from "better-auth/crypto"
import { validatePassword } from "@/server/auth/password-policy"
import { getDb } from "@/server/db/client"
import {
  accounts,
  authAccounts,
  documents,
  employerProfiles,
  organisationDocuments,
  organisations,
  users,
} from "@/server/db/schema"
import { writeAudit } from "@/server/services/audit"
import { notifyAdministrators, notifyRecipient } from "@/server/services/notifications"
import { getSetting } from "@/server/services/settings"
import type { PortalAccount } from "@/server/services/accounts"
import { EMPLOYER_PACK } from "@/server/services/document-packs"
import { normaliseNgPhone } from "@/server/identity/phone"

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
  const docs = await db
    .select({
      id: organisationDocuments.id,
      kind: organisationDocuments.kind,
      documentId: organisationDocuments.documentId,
      filename: documents.originalFilename,
    })
    .from(organisationDocuments)
    .innerJoin(documents, eq(documents.id, organisationDocuments.documentId))
    .where(eq(organisationDocuments.organisationId, organisation.id))
  return { organisation, documents: docs }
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
  decision: "approved" | "rejected" | "suspended" | "deactivated"
  reason?: string
  actor: PortalAccount
}) => {
  if ((input.decision === "rejected" || input.decision === "suspended") && !input.reason?.trim()) {
    throw new Error("A reason is required for this decision")
  }
  const db = getDb()
  const [organisation] = await db
    .select()
    .from(organisations)
    .where(eq(organisations.id, input.organisationId))
  if (!organisation) {
    throw new Error("Organisation not found")
  }
  await db
    .update(organisations)
    .set({ status: input.decision, updatedAt: new Date() })
    .where(eq(organisations.id, organisation.id))
  const members = await db
    .select()
    .from(accounts)
    .where(eq(accounts.organisationId, organisation.id))
  for (const member of members) {
    await notifyRecipient({
      recipientAccountId: member.id,
      recipientEmail: member.email,
      eventType: `employer.${input.decision}`,
      entityId: organisation.id,
      title: `Organisation ${input.decision}`,
      body: input.reason
        ? `Your organisation was ${input.decision}. ${input.reason}`
        : `Your organisation was ${input.decision}.`,
      href: "/employer",
      sendEmail: true,
    })
  }
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: `employer.${input.decision}`,
    entityType: "organisation",
    entityId: organisation.id,
    previousValue: { status: organisation.status },
    newValue: { status: input.decision, reason: input.reason ?? null },
  })
}

export const searchEmployers = async (input: {
  query?: string
  status?: string
  industry?: string
  page?: number
  pageSize?: number
}) => {
  const db = getDb()
  const page = Math.max(1, input.page ?? 1)
  const pageSize = Math.min(50, Math.max(1, input.pageSize ?? 20))
  const filters = []
  if (input.status) filters.push(eq(organisations.status, input.status))
  if (input.industry) filters.push(eq(organisations.industry, input.industry))
  if (input.query) {
    const term = `%${input.query}%`
    filters.push(or(ilike(organisations.name, term), ilike(organisations.cacNumber, term))!)
  }
  const where = filters.length ? and(...filters) : undefined
  const rows = await db
    .select()
    .from(organisations)
    .where(where)
    .orderBy(desc(organisations.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize)
  const orgDocs = await db
    .select({
      organisationId: organisationDocuments.organisationId,
      kind: organisationDocuments.kind,
      documentId: organisationDocuments.documentId,
      filename: documents.originalFilename,
    })
    .from(organisationDocuments)
    .innerJoin(documents, eq(documents.id, organisationDocuments.documentId))
  const docsByOrg = new Map<string, { kind: string; documentId: string; filename: string }[]>()
  for (const doc of orgDocs) {
    const list = docsByOrg.get(doc.organisationId) ?? []
    list.push({ kind: doc.kind, documentId: doc.documentId, filename: doc.filename })
    docsByOrg.set(doc.organisationId, list)
  }
  const enriched = rows.map((row) => ({
    ...row,
    documents: docsByOrg.get(row.id) ?? [],
  }))
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(organisations)
    .where(where)
  return { rows: enriched, total: Number(count), page, pageSize }
}

export const getEmployerOnboarding = async (account: PortalAccount) => {
  const data = await getOrganisationForAccount(account)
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
  await notifyAdministrators({
    eventType: "admin.submission",
    entityId: data.organisation.id,
    title: "Employer submitted for approval",
    body: "An employer submitted organisation details and the CAC pack.",
    href: "/admin/employers",
  })
  await notifyRecipient({
    recipientAccountId: account.id,
    recipientEmail: account.email,
    eventType: "admin.submission",
    entityId: data.organisation.id,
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
