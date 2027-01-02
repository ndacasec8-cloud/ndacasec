import type { SchoolConfig } from "@/school/school.config"
import type { Role } from "@/server/auth/roles"

const STATUS_LABELS: Record<string, string> = {
  unverified: "Email not confirmed",
  pending_verification: "Waiting for verification",
  incomplete: "Not submitted yet",
  pending_review: "Waiting for review",
  expired: "Deadline passed",
  claimed: "In review",
  needs_revision: "Needs revision",
  accepted: "Accepted",
  answered: "Answered",
  in_person: "In person",
  online: "Online",
}

export const sentenceCase = (value: string) => {
  const words = value.replaceAll(/[_.-]+/g, " ").trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

export const statusLabel = (status: string) => STATUS_LABELS[status] ?? sentenceCase(status)

export const applicationStatusLabel = (status: string, overrides: Record<string, string> = {}) => {
  const custom = overrides[status]?.trim()
  return custom || statusLabel(status)
}

const LISTING_STATUS_LABELS: Record<string, string> = { approved: "Published", closed: "Unpublished" }

export const listingStatusLabel = (status: string) => LISTING_STATUS_LABELS[status] ?? statusLabel(status)

const ROLE_KEYS: Record<Role, keyof SchoolConfig["roleLabels"]> = {
  student: "student",
  alumni: "alumni",
  employer: "employer",
  counsellor: "counsellor",
  casec_admin: "casecAdmin",
  system_admin: "systemAdmin",
}

export const roleLabel = (role: string, labels: SchoolConfig["roleLabels"]) =>
  role in ROLE_KEYS ? labels[ROLE_KEYS[role as Role]] : sentenceCase(role)
