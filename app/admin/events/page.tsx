import { requirePagePermission } from "@/server/auth/page-guards"
import {
  searchAdminAnnouncements,
  searchAdminEvents,
  searchAdminResources,
} from "@/server/services/content"
import { AnnouncementAdminNav } from "@/ui/admin-section-nav"
import { AdminContentManager } from "@/ui/admin-content-manager"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { LaunchContentButton } from "@/ui/launch-content-button"
import { textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"

const PATH = "/admin/events"

export default async function AdminEventsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePagePermission("content.manage")
  const params = await searchParams
  const filters = {
    query: textParam(params, "query"),
    status: textParam(params, "status"),
    category: textParam(params, "category"),
  }
  const [events, resources, announcements] = await Promise.all([
    searchAdminEvents(session.account, filters),
    searchAdminResources(session.account, { query: filters.query, status: filters.status }),
    searchAdminAnnouncements(session.account, { query: filters.query, status: filters.status }),
  ])
  return (
    <RoleShell
      title="Events"
      description="Career events students and graduates can register for."
    >
      <AnnouncementAdminNav current="/admin/events" />
      <LaunchContentButton />
      <FilterToolbar
        path={PATH}
        searchPlaceholder="Search events..."
        values={filters}
        resultCount={events.length}
        resultLabel="events"
        fields={[
          {
            key: "status",
            label: "Status",
            type: "select",
            emptyLabel: "All statuses",
            options: [
              { value: "draft", label: "Draft" },
              { value: "published", label: "Published" },
              { value: "cancelled", label: "Cancelled" },
              { value: "archived", label: "Archived" },
            ],
          },
          {
            key: "category",
            label: "Category",
            type: "text",
            emptyLabel: "Any",
            placeholder: "Category slug",
          },
        ]}
      />
      <AdminContentManager
        initialTab="Events"
        initialEvents={events.map((row) => ({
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
        }))}
        initialResources={resources.map((row) => ({
          id: row.id,
          title: row.title,
          description: row.description,
          categorySlug: row.categorySlug,
          externalUrl: row.externalUrl,
          documentId: row.documentId,
          status: row.status,
        }))}
        initialAnnouncements={announcements.map((row) => ({
          id: row.id,
          title: row.title,
          body: row.body,
          audience: row.audience,
          status: row.status,
        }))}
      />
    </RoleShell>
  )
}
