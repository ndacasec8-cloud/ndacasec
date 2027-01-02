import { requirePagePermission } from "@/server/auth/page-guards"
import { manageCategories } from "@/server/services/opportunities"
import { getSetting } from "@/server/services/settings"
import { AnnouncementAdminNav } from "@/ui/admin-section-nav"
import { AdminCategoriesManager } from "@/ui/admin-categories-manager"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"

const PATH = "/admin/categories"

export default async function AdminCategoriesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requirePagePermission("categories.manage")
  const params = await searchParams
  const filters = {
    query: textParam(params, "query"),
    status: textParam(params, "status"),
  }
  const term = filters.query?.trim().toLowerCase() ?? ""
  const [categories, statusLabels] = await Promise.all([
    manageCategories.list(),
    getSetting("applicationStatusLabels"),
  ])
  const filtered = categories.filter((cat) => {
    if (filters.status === "active" && !cat.active) return false
    if (filters.status === "inactive" && cat.active) return false
    if (!term) return true
    return cat.name.toLowerCase().includes(term) || cat.slug.toLowerCase().includes(term)
  })
  return (
    <RoleShell
      title="Categories & Status Labels"
      description="Managed categories for opportunities, resources, and events, plus application status labels."
    >
      <AnnouncementAdminNav current="/admin/categories" />
      <FilterToolbar
        path={PATH}
        searchPlaceholder="Search categories..."
        values={filters}
        resultCount={filtered.length}
        resultLabel="categories"
        fields={[
          {
            key: "status",
            label: "Status",
            type: "select",
            emptyLabel: "All statuses",
            options: [
              { value: "active", label: "Active" },
              { value: "inactive", label: "Inactive" },
            ],
          },
        ]}
      />
      <AdminCategoriesManager
        key={`${filters.query ?? ""}:${filters.status ?? ""}`}
        initialCategories={filtered.map((cat) => ({
          id: cat.id,
          name: cat.name,
          slug: cat.slug,
          kind: cat.kind,
          active: cat.active,
        }))}
        initialStatusLabels={
          statusLabels && typeof statusLabels === "object" && !Array.isArray(statusLabels)
            ? (statusLabels as Record<string, string>)
            : {}
        }
      />
    </RoleShell>
  )
}
