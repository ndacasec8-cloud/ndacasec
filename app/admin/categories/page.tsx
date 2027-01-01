import { requirePagePermission } from "@/server/auth/page-guards"
import { manageCategories } from "@/server/services/opportunities"
import { getSetting } from "@/server/services/settings"
import { AdminCategoriesManager } from "@/ui/admin-categories-manager"
import { RoleShell } from "@/ui/role-shell"

export default async function AdminCategoriesPage() {
  await requirePagePermission("categories.manage")
  const [categories, statusLabels] = await Promise.all([
    manageCategories.list(),
    getSetting("applicationStatusLabels"),
  ])
  return (
    <RoleShell title="Categories & Status Labels">
      <AdminCategoriesManager
        initialCategories={categories.map((cat) => ({ id: cat.id, name: cat.name, slug: cat.slug }))}
        initialStatusLabels={
          statusLabels && typeof statusLabels === "object" && !Array.isArray(statusLabels)
            ? (statusLabels as unknown as Record<string, string>)
            : {}
        }
      />
    </RoleShell>
  )
}
