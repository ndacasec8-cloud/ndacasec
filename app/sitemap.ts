import type { MetadataRoute } from "next"
import { listPublishedPages, listPublicEvents } from "@/server/services/content"
import { listPublicOpportunities } from "@/server/services/opportunities"
import { getAppUrl } from "@/server/config/env"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getAppUrl().replace(/\/$/, "")
  const staticRoutes = ["", "/about", "/contact", "/faq", "/opportunities", "/events", "/resources", "/alumni-connect", "/newsletter", "/privacy", "/terms"]
  const [opportunities, events, pages] = await Promise.all([
    listPublicOpportunities({ page: 1, pageSize: 50 }).catch(() => ({ rows: [] })),
    listPublicEvents().catch(() => ({ upcoming: [], past: [] })),
    listPublishedPages().catch(() => []),
  ])
  return [
    ...staticRoutes.map((path) => ({ url: `${base}${path || "/"}` })),
    ...opportunities.rows.map((row) => ({ url: `${base}/opportunities/${row.id}` })),
    ...[...events.upcoming, ...events.past].map((row) => ({ url: `${base}/events/${row.id}` })),
    ...pages.map((page) => ({ url: `${base}/pages/${page.slug}` })),
  ]
}
