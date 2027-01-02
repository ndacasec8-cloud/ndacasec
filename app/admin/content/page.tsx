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
import { textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"

const PATH = "/admin/content"

export default async function AdminContentPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePagePermission("content.manage")
  const params = await searchParams
  const filters = {
    query: textParam(params, "query"),
    status: textParam(params, "status"),
    audience: textParam(params, "audience"),
  }
  const [events, resources, announcements, pages, eventCategories, resourceCategories] = await Promise.all([
    searchAdminEvents(session.account, { query: filters.query, status: filters.status }),
    searchAdminResources(session.account, { query: filters.query, status: filters.status }),
    searchAdminAnnouncements(session.account, filters),
    listAdminPages(session.account),
    listActiveCategories("event"),
    listActiveCategories("resource"),
  ])
  return (
    <RoleShell
      title="Announcements"
      description="Announcements shown on dashboards and public pages."
    >
      <AnnouncementAdminNav current="/admin/content" />
      <FilterToolbar
        path={PATH}
        searchPlaceholder="Search announcements..."
        values={filters}
        resultCount={announcements.length}
        resultLabel="announcements"
        fields={[
          {
            key: "status",
            label: "Status",
            type: "select",
            emptyLabel: "All statuses",
            options: [
              { value: "draft", label: "Draft" },
              { value: "published", label: "Published" },
              { value: "archived", label: "Archived" },
            ],
          },
          {
            key: "audience",
            label: "Audience",
            type: "select",
            emptyLabel: "All audiences",
            options: [
              { value: "public", label: "Public" },
              { value: "student", label: "Students" },
              { value: "alumni", label: "Graduates" },
              { value: "employer", label: "Employers" },
              { value: "counsellor", label: "Counsellors" },
              { value: "all", label: "Everyone" },
            ],
          },
        ]}
      />
      <AdminContentManager
        initialTab="Announcements"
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