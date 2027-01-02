import type {
  AnnouncementRow,
  CategoryOption,
  EventRow,
  PageRow,
  ResourceRow,
} from "@/ui/admin-content-manager"

export const mapAdminEvent = (row: {
  id: string
  title: string
  description: string
  startsAt: Date
  endsAt?: Date | null
  location: string
  mode?: string | null
  meetingOrRegistrationUrl?: string | null
  categorySlug?: string | null
  recordingUrl?: string | null
  summary?: string | null
  organiser: string
  status: string
}): EventRow => ({
  id: row.id,
  title: row.title,
  description: row.description,
  startsAt: row.startsAt.toISOString(),
  endsAt: row.endsAt?.toISOString() ?? null,
  location: row.location,
  mode: row.mode,
  meetingOrRegistrationUrl: row.meetingOrRegistrationUrl,
  categorySlug: row.categorySlug,
  recordingUrl: row.recordingUrl,
  summary: row.summary,
  organiser: row.organiser,
  status: row.status,
})

export const mapAdminResource = (row: {
  id: string
  title: string
  description: string
  categorySlug: string | null
  kind?: string | null
  thumbnailUrl?: string | null
  duration?: string | null
  speaker?: string | null
  externalUrl: string | null
  documentId: string | null
  documentFilename?: string | null
  status: string
}): ResourceRow => ({
  id: row.id,
  title: row.title,
  description: row.description,
  categorySlug: row.categorySlug,
  kind: row.kind,
  thumbnailUrl: row.thumbnailUrl,
  duration: row.duration,
  speaker: row.speaker,
  externalUrl: row.externalUrl,
  documentId: row.documentId,
  documentFilename: row.documentFilename ?? null,
  status: row.status,
})

export const mapAdminAnnouncement = (row: {
  id: string
  title: string
  body: string
  audience: string
  linkUrl?: string | null
  status: string
}): AnnouncementRow => ({
  id: row.id,
  title: row.title,
  body: row.body,
  audience: row.audience,
  linkUrl: row.linkUrl ?? null,
  status: row.status,
})

export const mapAdminPage = (row: {
  id: string
  slug: string
  title: string
  body: string
  status: string
}): PageRow => ({
  id: row.id,
  slug: row.slug,
  title: row.title,
  body: row.body,
  status: row.status,
})

export const mapCategoryOptions = (rows: { slug: string; name: string }[]): CategoryOption[] =>
  rows.map((row) => ({ slug: row.slug, name: row.name }))
