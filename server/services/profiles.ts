import { and, eq, sql } from "drizzle-orm"
import { schoolConfig } from "@/school/school.config"
import { getDb } from "@/server/db/client"
import {
  accounts,
  alumniProfiles,
  documents,
  profileDocuments,
  studentProfiles,
} from "@/server/db/schema"
import { writeAudit } from "@/server/services/audit"
import type { PortalAccount } from "@/server/services/accounts"

export type ProfileInput = {
  phone?: string
  address?: string
  programme?: string
  department?: string
  level?: string
  graduationYear?: number
  qualification?: string
  matricNumber?: string
  cgpa?: number | null
  skills?: string[]
  interests?: string[]
  careerObjectives?: string
  biography?: string
  links?: string[]
  employmentStatus?: string
}

export type ProfileView = {
  accountId: string
  role: "student" | "alumni"
  fullName: string
  email: string
  status: string
  phone: string | null
  address: string | null
  programme: string | null
  department: string | null
  level: string | null
  graduationYear: number | null
  qualification: string | null
  matricNumber: string | null
  cgpa: string | null
  skills: string[]
  interests: string[]
  careerObjectives: string | null
  biography: string | null
  links: string[]
  employmentStatus: string | null
  cvDocumentId: string | null
  completeness: number
  missing: string[]
  documents: { id: string; kind: string; filename: string }[]
}

const REQUIRED_STUDENT = [
  "phone",
  "programme",
  "department",
  "level",
  "qualification",
  "matricNumber",
  "careerObjectives",
  "skills",
  "cv",
] as const

const REQUIRED_ALUMNI = [
  "phone",
  "programme",
  "department",
  "graduationYear",
  "qualification",
  "matricNumber",
  "careerObjectives",
  "skills",
  "cv",
] as const

const missingItems = (
  role: "student" | "alumni",
  profile: {
    phone: string | null
    programme: string | null
    department: string | null
    level?: string | null
    graduationYear?: number | null
    qualification: string | null
    matricNumber: string | null
    careerObjectives: string | null
    skills: string[]
    cvDocumentId: string | null
  },
): string[] => {
  const required = role === "student" ? REQUIRED_STUDENT : REQUIRED_ALUMNI
  const missing: string[] = []
  for (const field of required) {
    if (field === "skills" && profile.skills.length === 0) missing.push("skills")
    else if (field === "cv" && !profile.cvDocumentId) missing.push("cv")
    else if (field === "graduationYear" && !profile.graduationYear) missing.push("graduationYear")
    else if (field === "level" && !profile.level) missing.push("level")
    else if (
      field !== "skills" &&
      field !== "cv" &&
      field !== "graduationYear" &&
      field !== "level" &&
      !profile[field as keyof typeof profile]
    ) {
      missing.push(field)
    }
  }
  return missing
}

const completenessOf = (missing: string[], total: number) =>
  Math.round(((total - missing.length) / total) * 100)

const assertCampusLists = (input: ProfileInput) => {
  if (input.department && !schoolConfig.departments.includes(input.department)) {
    throw new Error("Department is not in the school list")
  }
  if (input.level && !schoolConfig.levels.includes(input.level)) {
    throw new Error("Level is not in the school list")
  }
  if (input.cgpa != null) {
    const max = Number(schoolConfig.gradingScale)
    if (Number.isNaN(input.cgpa) || input.cgpa < 0 || input.cgpa > max) {
      throw new Error("CGPA is outside the school grading scale")
    }
  }
}

export const ensureProfile = async (account: PortalAccount) => {
  if (account.role !== "student" && account.role !== "alumni") {
    throw new Error("Only students and alumni have career profiles")
  }
  const db = getDb()
  if (account.role === "student") {
    const [existing] = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.accountId, account.id))
    if (existing) return existing
    const [created] = await db
      .insert(studentProfiles)
      .values({
        accountId: account.id,
        department: account.department,
        level: account.level,
        matricNumber: account.matricNumber,
        phone: account.phone,
      })
      .returning()
    return created
  }
  const [existing] = await db
    .select()
    .from(alumniProfiles)
    .where(eq(alumniProfiles.accountId, account.id))
  if (existing) return existing
  const [created] = await db
    .insert(alumniProfiles)
    .values({
      accountId: account.id,
      department: account.department,
      graduationYear: account.graduationYear,
      matricNumber: account.matricNumber,
      phone: account.phone,
    })
    .returning()
  return created
}

const loadDocuments = async (accountId: string) => {
  const db = getDb()
  const rows = await db
    .select({
      id: documents.id,
      kind: profileDocuments.kind,
      filename: documents.originalFilename,
    })
    .from(profileDocuments)
    .innerJoin(documents, eq(documents.id, profileDocuments.documentId))
    .where(eq(profileDocuments.accountId, accountId))
  return rows
}

export const getOwnProfile = async (account: PortalAccount): Promise<ProfileView> => {
  await ensureProfile(account)
  return getProfileForAccount(account.id, account)
}

export const getProfileForAccount = async (
  accountId: string,
  viewer: PortalAccount,
): Promise<ProfileView> => {
  const db = getDb()
  const [subject] = await db.select().from(accounts).where(eq(accounts.id, accountId))
  if (!subject || (subject.role !== "student" && subject.role !== "alumni")) {
    throw new Error("Profile not found")
  }
  const isOwner = viewer.id === subject.id
  const isStaff = viewer.role === "casec_admin" || viewer.role === "system_admin"
  if (!isOwner && !isStaff) {
    throw new Error("Profile not found")
  }

  if (subject.role === "student") {
    const [profile] = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.accountId, subject.id))
    if (!profile) throw new Error("Profile not found")
    const missing = missingItems("student", profile)
    return {
      accountId: subject.id,
      role: "student",
      fullName: subject.fullName,
      email: subject.email,
      status: subject.status,
      phone: profile.phone,
      address: profile.address,
      programme: profile.programme,
      department: profile.department,
      level: profile.level,
      graduationYear: null,
      qualification: profile.qualification,
      matricNumber: profile.matricNumber,
      cgpa: profile.cgpa,
      skills: profile.skills,
      interests: profile.interests,
      careerObjectives: profile.careerObjectives,
      biography: profile.biography,
      links: (profile.links as string[]) ?? [],
      employmentStatus: null,
      cvDocumentId: profile.cvDocumentId,
      completeness: profile.completeness,
      missing,
      documents: await loadDocuments(subject.id),
    }
  }

  const [profile] = await db
    .select()
    .from(alumniProfiles)
    .where(eq(alumniProfiles.accountId, subject.id))
  if (!profile) throw new Error("Profile not found")
  const missing = missingItems("alumni", profile)
  return {
    accountId: subject.id,
    role: "alumni",
    fullName: subject.fullName,
    email: subject.email,
    status: subject.status,
    phone: profile.phone,
    address: profile.address,
    programme: profile.programme,
    department: profile.department,
    level: null,
    graduationYear: profile.graduationYear,
    qualification: profile.qualification,
    matricNumber: profile.matricNumber,
    cgpa: profile.cgpa,
    skills: profile.skills,
    interests: profile.interests,
    careerObjectives: profile.careerObjectives,
    biography: profile.biography,
    links: (profile.links as string[]) ?? [],
    employmentStatus: profile.employmentStatus,
    cvDocumentId: profile.cvDocumentId,
    completeness: profile.completeness,
    missing,
    documents: await loadDocuments(subject.id),
  }
}

const recalculate = async (account: PortalAccount) => {
  const view = await getProfileForAccount(account.id, account)
  const total = account.role === "student" ? REQUIRED_STUDENT.length : REQUIRED_ALUMNI.length
  const completeness = completenessOf(view.missing, total)
  const db = getDb()
  if (account.role === "student") {
    await db
      .update(studentProfiles)
      .set({ completeness, updatedAt: new Date() })
      .where(eq(studentProfiles.accountId, account.id))
  } else {
    await db
      .update(alumniProfiles)
      .set({ completeness, updatedAt: new Date() })
      .where(eq(alumniProfiles.accountId, account.id))
  }
  return completeness
}

export const updateProfile = async (
  account: PortalAccount,
  input: ProfileInput,
  actor: PortalAccount = account,
) => {
  if (account.role !== "student" && account.role !== "alumni") {
    throw new Error("Only students and alumni have career profiles")
  }
  if (actor.id !== account.id && actor.role !== "casec_admin" && actor.role !== "system_admin") {
    throw new Error("Profile not found")
  }
  assertCampusLists(input)
  await ensureProfile(account)
  const db = getDb()
  const patch = {
    phone: input.phone,
    address: input.address,
    programme: input.programme,
    department: input.department,
    qualification: input.qualification,
    matricNumber: input.matricNumber,
    cgpa: input.cgpa == null ? input.cgpa : String(input.cgpa),
    skills: input.skills,
    interests: input.interests,
    careerObjectives: input.careerObjectives,
    biography: input.biography,
    links: input.links,
    updatedAt: new Date(),
  }
  if (account.role === "student") {
    await db
      .update(studentProfiles)
      .set({ ...patch, level: input.level })
      .where(eq(studentProfiles.accountId, account.id))
  } else {
    await db
      .update(alumniProfiles)
      .set({
        ...patch,
        graduationYear: input.graduationYear,
        employmentStatus: input.employmentStatus,
      })
      .where(eq(alumniProfiles.accountId, account.id))
  }
  await recalculate(account)
  await writeAudit({
    actorAccountId: actor.id,
    actorUserId: actor.userId,
    action: "profile.updated",
    entityType: "profile",
    entityId: account.id,
  })
  return getProfileForAccount(account.id, actor)
}

export const attachProfileDocument = async (input: {
  account: PortalAccount
  documentId: string
  kind: "cv" | "supporting"
}) => {
  const db = getDb()
  const [document] = await db.select().from(documents).where(eq(documents.id, input.documentId))
  if (!document || document.ownerAccountId !== input.account.id || document.status !== "ready") {
    throw new Error("Document not found")
  }
  if (input.kind === "cv" && document.purpose !== "cv" && document.purpose !== "generated_cv") {
    throw new Error("CV uploads must use the cv purpose")
  }
  await ensureProfile(input.account)
  if (input.kind === "cv") {
    const existing = await db
      .select()
      .from(profileDocuments)
      .where(
        and(eq(profileDocuments.accountId, input.account.id), eq(profileDocuments.kind, "cv")),
      )
    for (const row of existing) {
      await db.delete(profileDocuments).where(eq(profileDocuments.id, row.id))
    }
    if (input.account.role === "student") {
      await db
        .update(studentProfiles)
        .set({ cvDocumentId: document.id, updatedAt: new Date() })
        .where(eq(studentProfiles.accountId, input.account.id))
    } else {
      await db
        .update(alumniProfiles)
        .set({ cvDocumentId: document.id, updatedAt: new Date() })
        .where(eq(alumniProfiles.accountId, input.account.id))
    }
  }
  await db.insert(profileDocuments).values({
    accountId: input.account.id,
    documentId: document.id,
    kind: input.kind,
  })
  await recalculate(input.account)
  await writeAudit({
    actorAccountId: input.account.id,
    actorUserId: input.account.userId,
    action: input.kind === "cv" ? "profile.cv_attached" : "profile.document_attached",
    entityType: "document",
    entityId: document.id,
  })
  return getOwnProfile(input.account)
}

export const removeProfileDocument = async (account: PortalAccount, documentId: string) => {
  const db = getDb()
  const [row] = await db
    .select()
    .from(profileDocuments)
    .where(
      and(eq(profileDocuments.accountId, account.id), eq(profileDocuments.documentId, documentId)),
    )
  if (!row) {
    throw new Error("Document not found")
  }
  await db.delete(profileDocuments).where(eq(profileDocuments.id, row.id))
  if (row.kind === "cv") {
    if (account.role === "student") {
      await db
        .update(studentProfiles)
        .set({ cvDocumentId: null, updatedAt: new Date() })
        .where(eq(studentProfiles.accountId, account.id))
    } else {
      await db
        .update(alumniProfiles)
        .set({ cvDocumentId: null, updatedAt: new Date() })
        .where(eq(alumniProfiles.accountId, account.id))
    }
  }
  await recalculate(account)
  await writeAudit({
    actorAccountId: account.id,
    actorUserId: account.userId,
    action: "profile.document_removed",
    entityType: "document",
    entityId: documentId,
  })
}

export const searchProfiles = async (input: {
  query?: string
  department?: string
  level?: string
  graduationYear?: number
  status?: string
  maxCompleteness?: number
  page?: number
  pageSize?: number
}) => {
  const db = getDb()
  const page = Math.max(1, input.page ?? 1)
  const pageSize = Math.min(50, Math.max(1, input.pageSize ?? 20))
  const studentRows = await db
    .select({
      accountId: studentProfiles.accountId,
      department: studentProfiles.department,
      level: studentProfiles.level,
      completeness: studentProfiles.completeness,
      fullName: accounts.fullName,
      email: accounts.email,
      status: accounts.status,
      role: accounts.role,
    })
    .from(studentProfiles)
    .innerJoin(accounts, eq(accounts.id, studentProfiles.accountId))
  const alumniRows = await db
    .select({
      accountId: alumniProfiles.accountId,
      department: alumniProfiles.department,
      level: sql<string | null>`null`,
      completeness: alumniProfiles.completeness,
      fullName: accounts.fullName,
      email: accounts.email,
      status: accounts.status,
      role: accounts.role,
      graduationYear: alumniProfiles.graduationYear,
    })
    .from(alumniProfiles)
    .innerJoin(accounts, eq(accounts.id, alumniProfiles.accountId))

  const combined = [
    ...studentRows.map((row) => ({ ...row, graduationYear: null as number | null })),
    ...alumniRows,
  ].filter((row) => {
    if (row.status === "retired") return false
    if (input.department && row.department !== input.department) return false
    if (input.level && row.level !== input.level) return false
    if (input.graduationYear && row.graduationYear !== input.graduationYear) return false
    if (input.status && row.status !== input.status) return false
    if (input.maxCompleteness != null && row.completeness > input.maxCompleteness) return false
    if (input.query) {
      const term = input.query.toLowerCase()
      if (
        !row.fullName.toLowerCase().includes(term) &&
        !row.email.toLowerCase().includes(term)
      ) {
        return false
      }
    }
    return true
  })
  const start = (page - 1) * pageSize
  return {
    rows: combined.slice(start, start + pageSize),
    total: combined.length,
    page,
    pageSize,
  }
}

export const isProfileComplete = async (account: PortalAccount): Promise<boolean> => {
  if (account.role !== "student" && account.role !== "alumni") return false
  const view = await getOwnProfile(account)
  return view.missing.length === 0
}
