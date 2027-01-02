import { requirePagePermission } from "@/server/auth/page-guards"
import {
  searchAdminAnnouncements,
  searchAdminEvents,
  searchAdminResources,
} from "@/server/services/content"
import { ResourceAdminNav } from "@/ui/admin-section-nav"
import { AdminContentManager } from "@/ui/admin-content-manager"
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
  const [events, resources, announcements] = await Promise.all([
    searchAdminEvents(session.account, { query: filters.query, status: filters.status }),
    searchAdminResources(session.account, filters),
    searchAdminAnnouncements(session.account, { query: filters.query, status: filters.status }),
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
            options: [
              { value: "career-guide", label: "Career guide" },
              { value: "cv-template", label: "CV template" },
              { value: "video", label: "Video" },
              { value: "link", label: "Link" },
            ],
          },
        ]}
      />
      <AdminContentManager
        initialTab="Resources"
        initialEvents={events.map((row) => ({
          id: row.id,
          title: row.title,
          description: row.description,
          startsAt: row.startsAt.toISOString(),
          location: row.location,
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
