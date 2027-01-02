import { requirePagePermission } from "@/server/auth/page-guards"
import {
  listAdminPages,
  searchAdminAnnouncements,
  searchAdminEvents,
  searchAdminResources,
} from "@/server/services/content"
import { listActiveCategories } from "@/server/services/opportunities"
import { ResourceAdminNav } from "@/ui/admin-section-nav"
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

const PATH = "/admin/resources"

export default async function AdminResourcesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePagePermission("content.manage")
  const params = await searchParams
  const filters = {
    query: textParam(params, "query"),
    status: textParam(params, "status"),
    category: textParam(params, "category"),
  }
  const [events, resources, announcements, pages, eventCategories, resourceCategories] = await Promise.all([
    searchAdminEvents(session.account, { query: filters.query, status: filters.status }),
    searchAdminResources(session.account, filters),
    searchAdminAnnouncements(session.account, { query: filters.query, status: filters.status }),
    listAdminPages(session.account),
    listActiveCategories("event"),
    listActiveCategories("resource"),
  ])
  return (
    <RoleShell
      title="Career resources"
      description="Guides, templates, and videos for students and graduates."
    >
      <ResourceAdminNav current="/admin/resources" />
      <FilterToolbar
        path={PATH}
        searchPlaceholder="Search resources..."
        values={filters}
        resultCount={resources.length}
        resultLabel="resources"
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
            key: "category",
            label: "Category",
            type: "select",
            emptyLabel: "All categories",
            options: resourceCategories.map((row) => ({ value: row.slug, label: row.name })),
          },
        ]}
      />
      <AdminContentManager
        initialTab="Resources"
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
