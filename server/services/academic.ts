import { inArray } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import { accounts, alumniProfiles, studentProfiles } from "@/server/db/schema"

export type AcademicRecord = {
  faculty: string | null
  department: string | null
  programme: string | null
  level: string | null
  graduationYear: number | null
  academicStatus: string | null
}

const emptyAcademic = (): AcademicRecord => ({
  faculty: null,
  department: null,
  programme: null,
  level: null,
  graduationYear: null,
  academicStatus: null,
})

export const loadAcademicRecords = async (accountIds: string[]) => {
  const records = new Map<string, AcademicRecord>()
  const ids = [...new Set(accountIds.filter(Boolean))]
  if (ids.length === 0) return records
  const db = getDb()
  const [people, students, alumni] = await Promise.all([
    db
      .select({
        id: accounts.id,
        role: accounts.role,
        faculty: accounts.faculty,
        department: accounts.department,
        level: accounts.level,
        graduationYear: accounts.graduationYear,
      })
      .from(accounts)
      .where(inArray(accounts.id, ids)),
    db
      .select({
        accountId: studentProfiles.accountId,
        faculty: studentProfiles.faculty,
        department: studentProfiles.department,
        programme: studentProfiles.programme,
        level: studentProfiles.level,
        graduationYear: studentProfiles.graduationYear,
        academicStatus: studentProfiles.academicStatus,
      })
      .from(studentProfiles)
      .where(inArray(studentProfiles.accountId, ids)),
    db
      .select({
        accountId: alumniProfiles.accountId,
        faculty: alumniProfiles.faculty,
        department: alumniProfiles.department,
        programme: alumniProfiles.programme,
        graduationYear: alumniProfiles.graduationYear,
      })
      .from(alumniProfiles)
      .where(inArray(alumniProfiles.accountId, ids)),
  ])
  const studentById = new Map(students.map((row) => [row.accountId, row]))
  const alumniById = new Map(alumni.map((row) => [row.accountId, row]))
  for (const person of people) {
    const student = studentById.get(person.id)
    const graduate = alumniById.get(person.id)
    records.set(person.id, {
      faculty: student?.faculty ?? graduate?.faculty ?? person.faculty,
      department: student?.department ?? graduate?.department ?? person.department,
      programme: student?.programme ?? graduate?.programme ?? null,
      level: student?.level ?? person.level,
      graduationYear: student?.graduationYear ?? graduate?.graduationYear ?? person.graduationYear,
      academicStatus: student?.academicStatus ?? (person.role === "alumni" ? "graduated" : null),
    })
  }
  for (const id of ids) {
    if (!records.has(id)) records.set(id, emptyAcademic())
  }
  return records
}

export const academicOf = (records: Map<string, AcademicRecord>, accountId: string | null | undefined) =>
  (accountId && records.get(accountId)) || emptyAcademic()
