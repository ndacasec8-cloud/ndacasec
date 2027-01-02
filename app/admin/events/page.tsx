import { requirePagePermission } from "@/server/auth/page-guards"
import {
  listAdminPages,
  searchAdminAnnouncements,
  searchAdminEvents,
  searchAdminResources,
} from "@/server/services/content"
import { listActiveCategories } from "@/server/services/opportunities"
import { AnnouncementAdminNav } from "@/ui/admin-section-nav"
import { AdminContentManager } from "@/ui/admin-content-manager"
import {
  mapAdminAnnouncement,
  mapAdminEvent,
  mapAdminPage,
  mapAdminResource,
  mapCategoryOptions,
} from "@/ui/admin-content-mappers"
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
  const [events, resources, announcements, pages, eventCategories, resourceCategories] = await Promise.all([
    searchAdminEvents(session.account, filters),
    searchAdminResources(session.account, { query: filters.query, status: filters.status }),
    searchAdminAnnouncements(session.account, { query: filters.query, status: filters.status }),
    listAdminPages(session.account),
    listActiveCategories("event"),
    listActiveCategories("resource"),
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
            type: "select",
            emptyLabel: "All categories",
            options: eventCategories.map((row) => ({ value: row.slug, label: row.name })),
          },
        ]}
      />
      <AdminContentManager
        initialTab="Events"
        initialEvents={events.map(mapAdminEvent)}
        initialResources={resources.map(mapAdminResource)}
        initialAnnouncements={announcements.map(mapAdminAnnouncement)}
        initialPages={pages.map(mapAdminPage)}
        eventCategories={mapCategoryOptions(eventCategories)}
        resourceCategories={mapCategoryOptions(resourceCategories)}
      />
    </RoleShell>
  )
}
