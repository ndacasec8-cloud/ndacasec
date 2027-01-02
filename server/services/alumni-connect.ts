import { and, desc, eq, or } from "drizzle-orm"
import { alias } from "drizzle-orm/pg-core"
import { getDb, getSql } from "@/server/db/client"
import {
  accounts,
  alumniConnections,
  alumniProfiles,
  directoryEntries,
  documents,
  profileDocuments,
} from "@/server/db/schema"
import { getObjectStore } from "@/server/files"
import { writeAudit } from "@/server/services/audit"
import { requireModule } from "@/server/services/configuration"
import { notifyRecipient } from "@/server/services/notifications"
import type { PortalAccount } from "@/server/services/accounts"
import { isCentreAdmin } from "@/server/auth/roles"

const DIRECTORY_ROLES = new Set(["student", "alumni", "casec_admin", "system_admin"])

const assertDirectoryViewer = (viewer: PortalAccount) => {
  if (!DIRECTORY_ROLES.has(viewer.role)) throw new Error("Directory not found")
}

const visible = (map: Record<string, boolean> | null | undefined, key: string, fallback = true) =>
  map && key in map ? Boolean(map[key]) : fallback

const facultySource = async () => {
  const sql = getSql()
  const rows = await sql<{ table_name: string }[]>`
    SELECT table_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND column_name = 'faculty'
      AND table_name IN ('alumni_profiles', 'accounts', 'student_profiles')
  `
  return rows.map((row) => row.table_name)
}

const facultyByAccount = async (accountIds: string[]) => {
  const map = new Map<string, string | null>()
  if (accountIds.length === 0) return map
  const tables = await facultySource()
  if (tables.length === 0) return map
  const sql = getSql()
  if (tables.includes("alumni_profiles")) {
    const rows = await sql<{ account_id: string; faculty: string | null }[]>`
      SELECT account_id, faculty FROM alumni_profiles WHERE account_id IN ${sql(accountIds)}
    `
    for (const row of rows) map.set(row.account_id, row.faculty)
    return map
  }
  if (tables.includes("accounts")) {
    const rows = await sql<{ id: string; faculty: string | null }[]>`
      SELECT id, faculty FROM accounts WHERE id IN ${sql(accountIds)}
    `
    for (const row of rows) map.set(row.id, row.faculty)
  }
  return map
}

export const listFacultyOptions = async () => {
  const tables = await facultySource()
  if (tables.length === 0) return [] as string[]
  const sql = getSql()
  const rows = tables.includes("alumni_profiles")
    ? await sql<{ faculty: string }[]>`
        SELECT DISTINCT faculty FROM alumni_profiles WHERE faculty IS NOT NULL AND faculty <> '' ORDER BY faculty
      `
    : await sql<{ faculty: string }[]>`
        SELECT DISTINCT faculty FROM accounts WHERE faculty IS NOT NULL AND faculty <> '' ORDER BY faculty
      `
  return rows.map((row) => row.faculty)
}

const connectionBetween = async (left: string, right: string) => {
  const db = getDb()
  const [row] = await db
    .select()
    .from(alumniConnections)
    .where(
      or(
        and(eq(alumniConnections.requesterAccountId, left), eq(alumniConnections.addresseeAccountId, right)),
        and(eq(alumniConnections.requesterAccountId, right), eq(alumniConnections.addresseeAccountId, left)),
      ),
    )
  return row ?? null
}

export const searchAlumniDirectory = async (input: {
  viewer: PortalAccount
  query?: string
  employer?: string
  industry?: string
  jobType?: string
  faculty?: string
  department?: string
  graduationYear?: number
}) => {
  await requireModule("alumni")
  assertDirectoryViewer(input.viewer)
  const db = getDb()
  const rows = await db
    .select({
      accountId: directoryEntries.accountId,
      visibleFields: directoryEntries.visibleFields,
      allowContact: directoryEntries.allowContact,
      mentoringAvailable: directoryEntries.mentoringAvailable,
      sector: directoryEntries.sector,
      optedIn: directoryEntries.optedIn,
      hiddenByStaff: directoryEntries.hiddenByStaff,
      fullName: accounts.fullName,
      email: accounts.email,
      status: accounts.status,
      avatarStatus: accounts.avatarStatus,
      avatarUpdatedAt: accounts.avatarUpdatedAt,
      department: alumniProfiles.department,
      programme: alumniProfiles.programme,
      graduationYear: alumniProfiles.graduationYear,
      currentEmployer: alumniProfiles.currentEmployer,
      jobTitle: alumniProfiles.jobTitle,
      jobType: alumniProfiles.jobType,
      industry: alumniProfiles.industry,
      location: alumniProfiles.location,
      biography: alumniProfiles.biography,
      mentoringAvailability: alumniProfiles.mentoringAvailability,
      fieldVisibility: alumniProfiles.fieldVisibility,
    })
    .from(directoryEntries)
    .innerJoin(accounts, eq(accounts.id, directoryEntries.accountId))
    .innerJoin(alumniProfiles, eq(alumniProfiles.accountId, directoryEntries.accountId))

  const faculties = await facultyByAccount(rows.map((row) => row.accountId))
  const query = input.query?.trim().toLowerCase()
  return rows
    .filter((row) => row.optedIn && !row.hiddenByStaff && row.status !== "retired")
    .filter((row) => {
      const visibility = (row.fieldVisibility as Record<string, boolean>) ?? {}
      const fields = (row.visibleFields as string[]) ?? []
      if (input.department && row.department !== input.department) return false
      if (input.graduationYear && row.graduationYear !== input.graduationYear) return false
      if (input.employer && !(row.currentEmployer ?? "").toLowerCase().includes(input.employer.toLowerCase())) {
        return false
      }
      if (input.industry && row.industry !== input.industry) return false
      if (input.jobType && row.jobType !== input.jobType) return false
      if (input.faculty && faculties.get(row.accountId) !== input.faculty) return false
      if (query) {
        const haystack = [row.fullName, row.currentEmployer, row.jobTitle, row.department, row.industry]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
        if (!haystack.includes(query)) return false
      }
      void visibility
      void fields
      return true
    })
    .map((row) => {
      const visibility = (row.fieldVisibility as Record<string, boolean>) ?? {}
      const fields = (row.visibleFields as string[]) ?? []
      const show = (key: string, legacy = true) =>
        visible(visibility, key, fields.includes(key) || legacy)
      return {
        accountId: row.accountId,
        avatarReady: row.avatarStatus === "ready",
        avatarVersion: row.avatarUpdatedAt?.getTime() ?? null,
        fullName: show("fullName") ? row.fullName : "Alumni",
        jobTitle: show("jobTitle") ? row.jobTitle : null,
        currentEmployer: show("currentEmployer") ? row.currentEmployer : null,
        industry: show("industry") ? row.industry : null,
        jobType: show("jobType") ? row.jobType : null,
        faculty: show("faculty") ? (faculties.get(row.accountId) ?? null) : null,
        department: show("department", fields.includes("department")) ? row.department : null,
        programme: row.programme,
        graduationYear: show("graduationYear", fields.includes("graduationYear")) ? row.graduationYear : null,
        location: show("location") ? row.location : null,
        shortBio: show("shortBio") ? row.biography : null,
        photoVisible: show("photo"),
        mentoringAvailable: row.mentoringAvailability !== "not_available" || row.mentoringAvailable,
        mentoringAvailability:
          row.mentoringAvailability === "available" || row.mentoringAvailability === "limited"
            ? row.mentoringAvailability
            : row.mentoringAvailable
              ? "available"
              : "not_available",
        sector: row.sector,
      }
    })
}

export const getDirectoryProfile = async (viewer: PortalAccount, accountId: string) => {
  await requireModule("alumni")
  assertDirectoryViewer(viewer)
  const db = getDb()
  const [row] = await db
    .select({
      accountId: directoryEntries.accountId,
      visibleFields: directoryEntries.visibleFields,
      allowContact: directoryEntries.allowContact,
      mentoringAvailable: directoryEntries.mentoringAvailable,
      optedIn: directoryEntries.optedIn,
      hiddenByStaff: directoryEntries.hiddenByStaff,
      fullName: accounts.fullName,
      email: accounts.email,
      status: accounts.status,
      avatarStatus: accounts.avatarStatus,
      avatarUpdatedAt: accounts.avatarUpdatedAt,
      department: alumniProfiles.department,
      programme: alumniProfiles.programme,
      graduationYear: alumniProfiles.graduationYear,
      currentEmployer: alumniProfiles.currentEmployer,
      jobTitle: alumniProfiles.jobTitle,
      jobType: alumniProfiles.jobType,
      industry: alumniProfiles.industry,
      location: alumniProfiles.location,
      linkedinUrl: alumniProfiles.linkedinUrl,
      biography: alumniProfiles.biography,
      highlights: alumniProfiles.highlights,
      fieldVisibility: alumniProfiles.fieldVisibility,
    })
    .from(directoryEntries)
    .innerJoin(accounts, eq(accounts.id, directoryEntries.accountId))
    .innerJoin(alumniProfiles, eq(alumniProfiles.accountId, directoryEntries.accountId))
    .where(eq(directoryEntries.accountId, accountId))
  if (!row || row.status === "retired") throw new Error("Directory not found")
  const staff = isCentreAdmin(viewer.role)
  if (!staff && (!row.optedIn || row.hiddenByStaff) && viewer.id !== accountId) {
    throw new Error("Directory not found")
  }
  const connection = viewer.id === accountId ? null : await connectionBetween(viewer.id, accountId)
  const connected = connection?.status === "accepted"
  const visibility = (row.fieldVisibility as Record<string, boolean>) ?? {}
  const fields = (row.visibleFields as string[]) ?? []
  const show = (key: string, legacy = true) => staff || viewer.id === accountId || visible(visibility, key, fields.includes(key) || legacy)
  const faculties = await facultyByAccount([accountId])
  const contactAllowed = connected && row.allowContact
  return {
    accountId: row.accountId,
    avatarReady: row.avatarStatus === "ready",
    avatarVersion: row.avatarUpdatedAt?.getTime() ?? null,
    fullName: show("fullName") ? row.fullName : "Alumni",
    programme: row.programme,
    jobTitle: show("jobTitle") ? row.jobTitle : null,
    currentEmployer: show("currentEmployer") ? row.currentEmployer : null,
    jobType: show("jobType") ? row.jobType : null,
    industry: show("industry") ? row.industry : null,
    location: show("location") ? row.location : null,
    faculty: show("faculty") ? (faculties.get(accountId) ?? null) : null,
    department: show("department", fields.includes("department")) ? row.department : null,
    graduationYear: show("graduationYear", fields.includes("graduationYear")) ? row.graduationYear : null,
    shortBio: show("shortBio") ? row.biography : null,
    highlights: show("highlights") ? row.highlights : null,
    photoVisible: show("photo"),
    mentoringAvailable: row.mentoringAvailable,
    email: contactAllowed ? row.email : null,
    linkedinUrl: contactAllowed && show("linkedinUrl", false) ? row.linkedinUrl : connected && row.allowContact ? row.linkedinUrl : null,
    connection: connection
      ? {
          id: connection.id,
          status: connection.status,
          requesterAccountId: connection.requesterAccountId,
          addresseeAccountId: connection.addresseeAccountId,
        }
      : null,
  }
}

export const openDirectoryPhoto = async (viewer: PortalAccount, accountId: string) => {
  const profile = await getDirectoryProfile(viewer, accountId)
  if (!profile.photoVisible) throw new Error("Directory not found")
  const db = getDb()
  const [photo] = await db
    .select({
      objectKey: documents.objectKey,
      contentType: documents.contentType,
      status: documents.status,
    })
    .from(profileDocuments)
    .innerJoin(documents, eq(documents.id, profileDocuments.documentId))
    .where(and(eq(profileDocuments.accountId, accountId), eq(profileDocuments.kind, "passport_photo")))
  if (!photo || photo.status !== "ready") throw new Error("Directory not found")
  const bytes = await getObjectStore().get(photo.objectKey)
  if (!bytes) throw new Error("Directory not found")
  return { bytes, contentType: photo.contentType }
}

export const directoryConnectStats = async (viewer: PortalAccount) => {
  const rows = await searchAlumniDirectory({ viewer })
  const locations = new Set(rows.map((row) => row.location).filter(Boolean))
  const employers = new Set(rows.map((row) => row.currentEmployer).filter(Boolean))
  const { listPublishedStories } = await import("@/server/services/stories")
  const stories = await listPublishedStories()
  return {
    alumni: rows.length,
    countries: locations.size,
    companies: employers.size,
    stories: stories.length,
  }
}

export const getOwnDirectoryPreference = async (account: PortalAccount) => {
  if (account.role !== "alumni") throw new Error("Directory not found")
  const db = getDb()
  const [row] = await db.select().from(directoryEntries).where(eq(directoryEntries.accountId, account.id))
  return {
    optedIn: row?.optedIn ?? false,
    mentoringAvailable: row?.mentoringAvailable ?? false,
    allowContact: row?.allowContact ?? false,
    visibleFields: (row?.visibleFields as string[]) ?? ["fullName", "graduationYear", "department"],
    sector: row?.sector ?? "",
  }
}

export const requestConnection = async (input: {
  account: PortalAccount
  addresseeAccountId: string
  message?: string
}) => {
  await requireModule("alumni")
  if (input.account.role !== "student" && input.account.role !== "alumni") {
    throw new Error("Directory not found")
  }
  if (input.account.id === input.addresseeAccountId) throw new Error("You cannot connect with yourself")
  const db = getDb()
  const [addressee] = await db.select().from(accounts).where(eq(accounts.id, input.addresseeAccountId))
  if (!addressee || addressee.role !== "alumni" || addressee.status !== "active") {
    throw new Error("Directory not found")
  }
  const [entry] = await db
    .select()
    .from(directoryEntries)
    .where(eq(directoryEntries.accountId, input.addresseeAccountId))
  if (!entry?.optedIn || entry.hiddenByStaff) throw new Error("Directory not found")
  const existing = await connectionBetween(input.account.id, input.addresseeAccountId)
  if (existing?.status === "blocked") throw new Error("This connection is not available")
  if (existing && (existing.status === "pending" || existing.status === "accepted")) {
    throw new Error("A connection request already exists")
  }
  if (existing) {
    await db.delete(alumniConnections).where(eq(alumniConnections.id, existing.id))
  }
  const [created] = await db
    .insert(alumniConnections)
    .values({
      requesterAccountId: input.account.id,
      addresseeAccountId: input.addresseeAccountId,
      status: "pending",
      message: input.message?.trim() || null,
    })
    .returning()
  await notifyRecipient({
    recipientAccountId: addressee.id,
    recipientEmail: addressee.email,
    eventType: "connection.updated",
    entityId: created.id,
    title: "New connection request",
    body: `${input.account.fullName} asked to connect.`,
    href: "/connections?tab=received",
    sendEmail: false,
  })
  return created
}

export const respondToConnection = async (input: {
  account: PortalAccount
  connectionId: string
  decision: "accepted" | "declined" | "blocked"
}) => {
  await requireModule("alumni")
  const db = getDb()
  const [row] = await db.select().from(alumniConnections).where(eq(alumniConnections.id, input.connectionId))
  if (!row || row.addresseeAccountId !== input.account.id) throw new Error("Connection not found")
  if (row.status !== "pending" && input.decision !== "blocked") throw new Error("Connection not found")
  await db
    .update(alumniConnections)
    .set({ status: input.decision, updatedAt: new Date() })
    .where(eq(alumniConnections.id, row.id))
  const requester = await db.select().from(accounts).where(eq(accounts.id, row.requesterAccountId))
  if (requester[0] && input.decision !== "blocked") {
    await notifyRecipient({
      recipientAccountId: requester[0].id,
      recipientEmail: requester[0].email,
      eventType: "connection.updated",
      entityId: row.id,
      title: "Connection request updated",
      body: `Your connection request was ${input.decision}.`,
      href: "/connections",
      sendEmail: false,
    })
  }
  return { ok: true }
}

export const cancelConnection = async (account: PortalAccount, connectionId: string) => {
  const db = getDb()
  const [row] = await db.select().from(alumniConnections).where(eq(alumniConnections.id, connectionId))
  if (!row || row.requesterAccountId !== account.id || row.status !== "pending") {
    throw new Error("Connection not found")
  }
  await db.delete(alumniConnections).where(eq(alumniConnections.id, row.id))
  return { ok: true }
}

export const listOwnConnections = async (account: PortalAccount) => {
  await requireModule("alumni")
  if (account.role !== "student" && account.role !== "alumni") throw new Error("Connection not found")
  const db = getDb()
  const requester = alias(accounts, "requester")
  const addressee = alias(accounts, "addressee")
  const rows = await db
    .select({
      id: alumniConnections.id,
      status: alumniConnections.status,
      message: alumniConnections.message,
      requesterAccountId: alumniConnections.requesterAccountId,
      addresseeAccountId: alumniConnections.addresseeAccountId,
      requesterName: requester.fullName,
      addresseeName: addressee.fullName,
      updatedAt: alumniConnections.updatedAt,
    })
    .from(alumniConnections)
    .innerJoin(requester, eq(requester.id, alumniConnections.requesterAccountId))
    .innerJoin(addressee, eq(addressee.id, alumniConnections.addresseeAccountId))
    .where(
      or(
        eq(alumniConnections.requesterAccountId, account.id),
        eq(alumniConnections.addresseeAccountId, account.id),
      ),
    )
    .orderBy(desc(alumniConnections.updatedAt))
  return {
    pending: rows.filter((row) => row.status === "pending" && row.requesterAccountId === account.id),
    received: rows.filter((row) => row.status === "pending" && row.addresseeAccountId === account.id),
    connected: rows.filter((row) => row.status === "accepted"),
  }
}

export const listConnectionsForStaff = async (actor: PortalAccount) => {
  if (!isCentreAdmin(actor.role)) throw new Error("Connection not found")
  const db = getDb()
  const requester = alias(accounts, "requester")
  const addressee = alias(accounts, "addressee")
  return db
    .select({
      id: alumniConnections.id,
      status: alumniConnections.status,
      message: alumniConnections.message,
      requesterName: requester.fullName,
      addresseeName: addressee.fullName,
      requesterAccountId: alumniConnections.requesterAccountId,
      addresseeAccountId: alumniConnections.addresseeAccountId,
      updatedAt: alumniConnections.updatedAt,
    })
    .from(alumniConnections)
    .innerJoin(requester, eq(requester.id, alumniConnections.requesterAccountId))
    .innerJoin(addressee, eq(addressee.id, alumniConnections.addresseeAccountId))
    .orderBy(desc(alumniConnections.updatedAt))
}

export const moderateConnection = async (input: {
  actor: PortalAccount
  connectionId: string
  action: "remove" | "block"
}) => {
  if (!isCentreAdmin(input.actor.role)) throw new Error("Connection not found")
  const db = getDb()
  const [row] = await db.select().from(alumniConnections).where(eq(alumniConnections.id, input.connectionId))
  if (!row) throw new Error("Connection not found")
  if (input.action === "remove") {
    await db.delete(alumniConnections).where(eq(alumniConnections.id, row.id))
  } else {
    await db
      .update(alumniConnections)
      .set({ status: "blocked", updatedAt: new Date() })
      .where(eq(alumniConnections.id, row.id))
  }
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: input.action === "remove" ? "connection.removed" : "connection.blocked",
    entityType: "alumni_connection",
    entityId: row.id,
    newValue: { action: input.action },
  })
  return { ok: true }
}
