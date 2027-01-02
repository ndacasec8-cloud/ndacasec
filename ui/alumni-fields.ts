export const JOB_TYPES = [
  { value: "full-time", label: "Full-time" },
  { value: "part-time", label: "Part-time" },
  { value: "contract", label: "Contract" },
  { value: "self-employed", label: "Self-employed" },
  { value: "military-service", label: "Military service" },
  { value: "further-study", label: "Further study" },
  { value: "internship", label: "Internship" },
  { value: "not-working", label: "Not currently working" },
  { value: "other", label: "Other" },
] as const

export const INDUSTRIES = [
  { value: "technology", label: "Technology" },
  { value: "finance", label: "Finance" },
  { value: "healthcare", label: "Healthcare" },
  { value: "legal", label: "Legal" },
  { value: "education", label: "Education" },
  { value: "government", label: "Government" },
  { value: "engineering", label: "Engineering" },
  { value: "media", label: "Media" },
  { value: "nonprofit", label: "Nonprofit" },
  { value: "other", label: "Other" },
] as const

export const DIRECTORY_VISIBILITY_FIELDS = [
  { key: "photo", label: "Photo" },
  { key: "currentEmployer", label: "Current employer" },
  { key: "jobTitle", label: "Job title" },
  { key: "jobType", label: "Job type" },
  { key: "industry", label: "Industry" },
  { key: "location", label: "Location" },
  { key: "linkedinUrl", label: "LinkedIn" },
  { key: "shortBio", label: "Short bio" },
  { key: "highlights", label: "Highlights" },
  { key: "faculty", label: "Faculty" },
  { key: "department", label: "Department" },
  { key: "graduationYear", label: "Graduation year" },
  { key: "programme", label: "Programme" },
] as const

export const MENTORING_AVAILABILITY = [
  { value: "available", label: "Available to mentor" },
  { value: "limited", label: "Limited availability" },
  { value: "not_available", label: "Not available" },
] as const

export const mentoringLabel = (value: string | null | undefined) =>
  MENTORING_AVAILABILITY.find((item) => item.value === value)?.label ?? "Not available"

export const jobTypeLabel = (value: string | null | undefined) =>
  JOB_TYPES.find((item) => item.value === value)?.label ?? value ?? null

export const industryLabel = (value: string | null | undefined) =>
  INDUSTRIES.find((item) => item.value === value)?.label ?? value ?? null
