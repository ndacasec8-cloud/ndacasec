export type AcademicFields = {
  faculty?: string | null
  department?: string | null
  level?: string | null
  programme?: string | null
  graduationYear?: number | string | null
  academicStatus?: string | null
}

const statusLabel = (value: string | null | undefined) => {
  if (value === "current_student") return "Current student"
  if (value === "graduated") return "Graduated"
  return value?.trim() || null
}

export const academicSummary = (row: AcademicFields) => {
  const parts = [
    row.faculty,
    row.department,
    row.programme,
    row.level ? `Level ${row.level}` : null,
    row.graduationYear ? String(row.graduationYear) : null,
    statusLabel(row.academicStatus),
  ]
    .map((part) => (part == null ? "" : String(part).trim()))
    .filter(Boolean)
  return parts.length ? parts.join(" · ") : "Academic details not recorded"
}

export const academicFacts = (row: AcademicFields) => [
  { label: "Faculty", value: row.faculty },
  { label: "Department", value: row.department },
  { label: "Programme", value: row.programme },
  { label: "Level", value: row.level },
  { label: "Graduation year", value: row.graduationYear },
  { label: "Academic status", value: statusLabel(row.academicStatus) },
]
