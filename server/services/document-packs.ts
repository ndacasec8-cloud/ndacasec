import { getSetting } from "@/server/services/settings"

export const STUDENT_PACK_DEFAULT = ["passport_photo", "cv", "student_id"] as const
export const GRADUATE_PACK_DEFAULT = ["passport_photo", "cv", "graduation_proof"] as const
export const EMPLOYER_PACK = ["cac_certificate", "company_profile", "contact_identification"] as const

export type ProfileDocumentKind =
  | "cv"
  | "supporting"
  | "passport_photo"
  | "student_id"
  | "admission_letter"
  | "graduation_proof"

export const PROFILE_DOCUMENT_KINDS: ProfileDocumentKind[] = [
  "cv",
  "supporting",
  "passport_photo",
  "student_id",
  "admission_letter",
  "graduation_proof",
]

export const isProfileDocumentKind = (value: string): value is ProfileDocumentKind =>
  (PROFILE_DOCUMENT_KINDS as string[]).includes(value)

const asList = (value: unknown, fallback: readonly string[]) =>
  Array.isArray(value) && value.every((item) => typeof item === "string") && value.length > 0
    ? value
    : [...fallback]

export const studentDocumentPack = async () =>
  asList(await getSetting("studentDocumentPack"), STUDENT_PACK_DEFAULT)

export const graduateDocumentPack = async () =>
  asList(await getSetting("graduateDocumentPack"), GRADUATE_PACK_DEFAULT)

export const packItemSatisfied = (required: string, kinds: Set<string>) => {
  if (required === "student_id") {
    return kinds.has("student_id") || kinds.has("admission_letter")
  }
  return kinds.has(required)
}

export const missingPackItems = (required: string[], kinds: Set<string>) =>
  required.filter((item) => !packItemSatisfied(item, kinds))
