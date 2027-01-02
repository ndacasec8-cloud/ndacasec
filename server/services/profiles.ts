import { and, eq, sql } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import {
  accounts,
  alumniProfiles,
  directoryEntries,
  documents,
  profileDocuments,
  studentProfiles,
} from "@/server/db/schema"
import { writeAudit } from "@/server/services/audit"
import type { PortalAccount } from "@/server/services/accounts"
import {
  graduateDocumentPack,
  missingPackItems,
  studentDocumentPack,
  type ProfileDocumentKind,
} from "@/server/services/document-packs"
import { departmentBelongsToFaculty, facultyForDepartment } from "@/school/campus"
import { getLiveSchoolConfig } from "@/server/services/overlay"

export type ProfileInput = {
  phone?: string
  address?: string
  programme?: string
  faculty?: string
  department?: string
  level?: string
  academicStatus?: "current_student" | "graduated"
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
  currentEmployer?: string
  jobTitle?: string
  jobType?: string
  industry?: string
  location?: string
  linkedinUrl?: string
  highlights?: string
  mentoringAvailability?: "available" | "limited" | "not_available"
  fieldVisibility?: Record<string, boolean>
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
  faculty: string | null
  department: string | null
  level: string | null
  academicStatus: string | null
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
  currentEmployer: string | null
  jobTitle: string | null
  jobType: string | null
  industry: string | null
  location: string | null
  linkedinUrl: string | null
  highlights: string | null
  mentoringAvailability: "available" | "limited" | "not_available"
  fieldVisibility: Record<string, boolean>
  cvDocumentId: string | null
  completeness: number
  missing: string[]
  checklist: { key: string; done: boolean }[]
  documents: { id: string; kind: string; filename: string }[]
}

const REQUIRED_STUDENT = [
  "academicStatus",
  "phone",
  "programme",
  "faculty",
  "department",
  "level",
  "qualification",
  "matricNumber",
  "careerObjectives",
  "skills",
] as const

const REQUIRED_ALUMNI = [
  "phone",
  "programme",
  "faculty",
  "department",
  "graduationYear",
  "qualification",
  "matricNumber",
  "careerObjectives",
  "skills",
] as const

const missingItems = (
  role: "student" | "alumni",
  profile: {
    phone: string | null
    programme: string | null
    faculty: string | null
    department: string | null
    level?: string | null
    academicStatus?: string | null
    graduationYear?: number | null
    qualification: string | null
    matricNumber: string | null
    careerObjectives: string | null
    skills: string[]
  },
  packMissing: string[],
): string[] => {
  const required = role === "student" ? REQUIRED_STUDENT : REQUIRED_ALUMNI
  const missing: string[] = []
  for (const field of required) {
    if (field === "skills" && profile.skills.length === 0) missing.push("skills")
    else if (field === "graduationYear" && !profile.graduationYear) missing.push("graduationYear")
    else if (field === "level" && profile.academicStatus !== "graduated" && !profile.level) {
      missing.push("level")
    }
    else if (field === "academicStatus" && !profile.academicStatus) missing.push("academicStatus")
    else if (
      field !== "skills" &&
      field !== "graduationYear" &&
      field !== "level" &&
      field !== "academicStatus" &&
      !profile[field as keyof typeof profile]
    ) {
      missing.push(field)
    }
  }
  if (
    role === "student" &&
    (profile.academicStatus === "graduated" ||
      (profile.graduationYear != null && profile.graduationYear < new Date().getFullYear())) &&
    !profile.graduationYear
  ) {
    missing.push("graduationYear")
  }
  return [...missing, ...packMissing]
}

const completenessOf = (missing: string[], total: number) =>
  Math.round(((total - missing.length) / total) * 100)

const assertCampusLists = async (input: ProfileInput) => {
  const school = await getLiveSchoolConfig()
  if (input.faculty && !school.faculties.some((faculty) => faculty.name === input.faculty)) {
    throw new Error("Faculty is not in the school list")
  }
  if (input.department && !school.departments.includes(input.department)) {
    throw new Error("Department is not in the school list")
  }
  if (input.faculty && input.department && !departmentBelongsToFaculty(school.faculties, input.faculty, input.department)) {
    throw new Error("Department does not belong to the selected faculty")
  }
  if (!input.faculty && input.department) {
    input.faculty = facultyForDepartment(school.faculties, input.department) ?? undefined
  }
  if (input.level && !school.levels.includes(input.level)) {
    throw new Error("Level is not in the school list")
  }
  if (input.cgpa != null) {
    const max = Number(school.gradingScale)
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
        faculty: account.faculty,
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
      faculty: account.faculty,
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
    const documentsForAccount = await loadDocuments(subject.id)
    const pack = await studentDocumentPack()
    const graduatePack = await graduateDocumentPack()
    const kinds = new Set(documentsForAccount.map((row) => row.kind))
    const graduated =
      profile.academicStatus === "graduated" ||
      (profile.graduationYear != null && profile.graduationYear < new Date().getFullYear())
    const missing = missingItems(
      "student",
      profile,
      missingPackItems(graduated ? graduatePack : pack, kinds),
    )
    const requiredFields = REQUIRED_STUDENT.filter(
      (field) => !(graduated && field === "level"),
    )
    const requiredPack = graduated ? graduatePack : pack
    const total = requiredFields.length + (graduated ? 1 : 0) + requiredPack.length
    const checklist = [
      ...requiredFields.map((key) => ({ key, done: !missing.includes(key) })),
      ...(graduated ? [{ key: "graduationYear", done: !missing.includes("graduationYear") }] : []),
      ...requiredPack.map((key) => ({ key, done: !missing.includes(key) })),
    ]
    return {
      accountId: subject.id,
      role: "student",
      fullName: subject.fullName,
      email: subject.email,
      status: subject.status,
      phone: profile.phone,
      address: profile.address,
      programme: profile.programme,
      faculty: profile.faculty,
      department: profile.department,
      level: profile.level,
      academicStatus: profile.academicStatus,
      graduationYear: profile.graduationYear,
      qualification: profile.qualification,
      matricNumber: profile.matricNumber,
      cgpa: profile.cgpa,
      skills: profile.skills,
      interests: profile.interests,
      careerObjectives: profile.careerObjectives,
      biography: profile.biography,
      links: (profile.links as string[]) ?? [],
      employmentStatus: null,
      currentEmployer: null,
      jobTitle: null,
      jobType: null,
      industry: null,
      location: null,
      linkedinUrl: null,
      highlights: null,
      mentoringAvailability: "not_available",
      fieldVisibility: {},
      cvDocumentId: profile.cvDocumentId,
      completeness: completenessOf(missing, Math.max(total, missing.length)),
      missing,
      checklist,
      documents: documentsForAccount,
    }
  }

  const [profile] = await db
    .select()
    .from(alumniProfiles)
    .where(eq(alumniProfiles.accountId, subject.id))
  if (!profile) throw new Error("Profile not found")
  const documentsForAccount = await loadDocuments(subject.id)
  const graduatePack = await graduateDocumentPack()
  const kinds = new Set(documentsForAccount.map((row) => row.kind))
  const missing = missingItems("alumni", profile, missingPackItems(graduatePack, kinds))
  return {
    accountId: subject.id,
    role: "alumni",
    fullName: subject.fullName,
    email: subject.email,
    status: subject.status,
    phone: profile.phone,
    address: profile.address,
    programme: profile.programme,
    faculty: profile.faculty,
    department: profile.department,
    level: null,
    academicStatus: "graduated",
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
    currentEmployer: profile.currentEmployer,
    jobTitle: profile.jobTitle,
    jobType: profile.jobType,
    industry: profile.industry,
    location: profile.location,
    linkedinUrl: profile.linkedinUrl,
    highlights: profile.highlights,
    mentoringAvailability:
      profile.mentoringAvailability === "available" || profile.mentoringAvailability === "limited"
        ? profile.mentoringAvailability
        : "not_available",
    fieldVisibility: (profile.fieldVisibility as Record<string, boolean>) ?? {},
    cvDocumentId: profile.cvDocumentId,
    completeness: completenessOf(missing, REQUIRED_ALUMNI.length + graduatePack.length),
    missing,
    checklist: [
      ...REQUIRED_ALUMNI.map((key) => ({ key, done: !missing.includes(key) })),
      ...graduatePack.map((key) => ({ key, done: !missing.includes(key) })),
    ],
    documents: documentsForAccount,
  }
}

const recalculate = async (account: PortalAccount) => {
  const view = await getProfileForAccount(account.id, account)
  const completeness = view.completeness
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
  await assertCampusLists(input)
  await ensureProfile(account)
  const db = getDb()
  const patch = {
    ...(input.phone !== undefined ? { phone: input.phone } : {}),
    ...(input.address !== undefined ? { address: input.address } : {}),
    ...(input.programme !== undefined ? { programme: input.programme } : {}),
    ...(input.faculty !== undefined ? { faculty: input.faculty } : {}),
    ...(input.department !== undefined ? { department: input.department } : {}),
    ...(input.qualification !== undefined ? { qualification: input.qualification } : {}),
    ...(input.matricNumber !== undefined
      ? { matricNumber: input.matricNumber.trim().toUpperCase() }
      : {}),
    ...(input.cgpa !== undefined
      ? { cgpa: input.cgpa == null ? null : String(input.cgpa) }
      : {}),
    ...(input.skills !== undefined ? { skills: input.skills } : {}),
    ...(input.interests !== undefined ? { interests: input.interests } : {}),
    ...(input.careerObjectives !== undefined ? { careerObjectives: input.careerObjectives } : {}),
    ...(input.biography !== undefined ? { biography: input.biography } : {}),
    ...(input.links !== undefined ? { links: input.links } : {}),
    updatedAt: new Date(),
  }
  if (account.role === "student") {
    await db
      .update(studentProfiles)
      .set({
        ...patch,
        ...(input.level !== undefined ? { level: input.level } : {}),
        ...(input.academicStatus !== undefined ? { academicStatus: input.academicStatus } : {}),
        ...(input.graduationYear !== undefined
          ? { graduationYear: input.graduationYear }
          : input.academicStatus === "current_student"
            ? { graduationYear: null }
            : {}),
      })
      .where(eq(studentProfiles.accountId, account.id))
  } else {
    await db
      .update(alumniProfiles)
      .set({
        ...patch,
        ...(input.graduationYear !== undefined ? { graduationYear: input.graduationYear } : {}),
        ...(input.employmentStatus !== undefined
          ? { employmentStatus: input.employmentStatus }
          : {}),
        ...(input.currentEmployer !== undefined ? { currentEmployer: input.currentEmployer } : {}),
        ...(input.jobTitle !== undefined ? { jobTitle: input.jobTitle } : {}),
        ...(input.jobType !== undefined ? { jobType: input.jobType } : {}),
        ...(input.industry !== undefined ? { industry: input.industry } : {}),
        ...(input.location !== undefined ? { location: input.location } : {}),
        ...(input.linkedinUrl !== undefined ? { linkedinUrl: input.linkedinUrl } : {}),
        ...(input.highlights !== undefined ? { highlights: input.highlights } : {}),
        ...(input.mentoringAvailability !== undefined
          ? { mentoringAvailability: input.mentoringAvailability }
          : {}),
        ...(input.fieldVisibility !== undefined ? { fieldVisibility: input.fieldVisibility } : {}),
      })
      .where(eq(alumniProfiles.accountId, account.id))
    if (input.mentoringAvailability !== undefined) {
      await db
        .update(directoryEntries)
        .set({
          mentoringAvailable: input.mentoringAvailability !== "not_available",
          updatedAt: new Date(),
        })
        .where(eq(directoryEntries.accountId, account.id))
    }
  }
  if (input.matricNumber || input.faculty || input.department || input.level || input.graduationYear || input.phone) {
    await db
      .update(accounts)
      .set({
        matricNumber: input.matricNumber?.trim().toUpperCase() ?? account.matricNumber,
        faculty: input.faculty ?? account.faculty,
        department: input.department ?? account.department,
        level: input.level ?? account.level,
        graduationYear: input.graduationYear ?? account.graduationYear,
        phone: input.phone ?? account.phone,
        updatedAt: new Date(),
      })
      .where(eq(accounts.id, account.id))
  }
  await recalculate(account)
  const { classifyStudentFromProfile } = await import("@/server/services/classification")
  if (account.role === "student") {
    await classifyStudentFromProfile(account.id)
  }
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
  kind: ProfileDocumentKind
}) => {
  const db = getDb()
  const [document] = await db.select().from(documents).where(eq(documents.id, input.documentId))
  if (!document || document.ownerAccountId !== input.account.id || document.status !== "ready") {
    throw new Error("Document not found")
  }
  if (input.kind === "cv" && document.purpose !== "cv" && document.purpose !== "generated_cv") {
    throw new Error("CV uploads must use the cv purpose")
  }
  if (input.kind === "passport_photo" && document.purpose !== "passport_photo" && document.purpose !== "profile_image") {
    throw new Error("Passport photo uploads must use the passport photo purpose")
  }
  if (
    input.kind !== "cv" &&
    input.kind !== "passport_photo" &&
    input.kind !== "supporting" &&
    document.purpose !== input.kind &&
    document.purpose !== "supporting_document" &&
    document.purpose !== "verification_evidence"
  ) {
    throw new Error("Document purpose does not match the profile pack item")
  }
  await ensureProfile(input.account)
  if (input.kind !== "supporting") {
    const existing = await db
      .select()
      .from(profileDocuments)
      .where(
        and(eq(profileDocuments.accountId, input.account.id), eq(profileDocuments.kind, input.kind)),
      )
    for (const row of existing) {
      await db.delete(profileDocuments).where(eq(profileDocuments.id, row.id))
    }
    if (input.kind === "cv") {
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
  if (input.kind === "graduation_proof" && input.account.role === "student") {
    const { classifyStudentFromProfile } = await import("@/server/services/classification")
    await classifyStudentFromProfile(input.account.id)
  }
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
  faculty?: string
  department?: string
  level?: string
  graduationYear?: number
  status?: string
  verification?: string
  role?: string
  academicStatus?: string
  maxCompleteness?: number
  page?: number
  pageSize?: number
}) => {
  const db = getDb()
  const page = Math.max(1, input.page ?? 1)
  const pageSize = Math.min(input.pageSize === 2000 ? 2000 : 50, Math.max(1, input.pageSize ?? 20))
  const studentRows = await db
    .select({
      accountId: studentProfiles.accountId,
      faculty: studentProfiles.faculty,
      department: studentProfiles.department,
      programme: studentProfiles.programme,
      level: studentProfiles.level,
      completeness: studentProfiles.completeness,
      fullName: accounts.fullName,
      email: accounts.email,
      status: accounts.status,
      role: accounts.role,
      graduationYear: studentProfiles.graduationYear,
      academicStatus: studentProfiles.academicStatus,
    })
    .from(studentProfiles)
    .innerJoin(accounts, eq(accounts.id, studentProfiles.accountId))
  const alumniRows = await db
    .select({
      accountId: alumniProfiles.accountId,
      faculty: alumniProfiles.faculty,
      department: alumniProfiles.department,
      programme: alumniProfiles.programme,
      level: sql<string | null>`null`,
      completeness: alumniProfiles.completeness,
      fullName: accounts.fullName,
      email: accounts.email,
      status: accounts.status,
      role: accounts.role,
      graduationYear: alumniProfiles.graduationYear,
      academicStatus: sql<string | null>`'graduated'`,
    })
    .from(alumniProfiles)
    .innerJoin(accounts, eq(accounts.id, alumniProfiles.accountId))

  const combined = [...studentRows, ...alumniRows].filter((row) => {
    if (row.status === "retired") return false
    if (input.faculty && row.faculty !== input.faculty) return false
    if (input.department && row.department !== input.department) return false
    if (input.level && row.level !== input.level) return false
    if (input.graduationYear && row.graduationYear !== input.graduationYear) return false
    if (input.status && row.status !== input.status) return false
    if (input.verification === "waiting" && row.status !== "pending_verification") return false
    if (input.verification === "unverified" && row.status !== "unverified") return false
    if (input.verification === "verified" && row.status !== "active") return false
    if (input.verification === "rejected" && row.status !== "rejected") return false
    if (input.role && row.role !== input.role) return false
    if (input.academicStatus && row.academicStatus !== input.academicStatus) return false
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

const csvCell = (value: string | number | null) => {
  const text = value == null ? "" : String(value)
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

export const exportProfilesCsv = async (input: Parameters<typeof searchProfiles>[0]) => {
  const result = await searchProfiles({ ...input, page: 1, pageSize: 2000 })
  const header = ["Name", "Email", "Role", "Faculty", "Department", "Programme", "Level", "Graduation year", "Academic status", "Status", "Complete"]
  const lines = result.rows.map((row) =>
    [row.fullName, row.email, row.role, row.faculty, row.department, row.programme, row.level, row.graduationYear, row.academicStatus, row.status, `${row.completeness}%`]
      .map(csvCell)
      .join(","),
  )
  return [header.join(","), ...lines].join("\n")
}

export const isProfileComplete = async (account: PortalAccount): Promise<boolean> => {
  if (account.role !== "student" && account.role !== "alumni") return false
  const view = await getOwnProfile(account)
  return view.missing.length === 0
}
