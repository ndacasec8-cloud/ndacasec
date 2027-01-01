import { requirePagePermission } from "@/server/auth/page-guards"
import { listAdminOpportunities, manageCategories } from "@/server/services/opportunities"
import { AdminOpportunitiesManager } from "@/ui/admin-opportunities-manager"
import { RoleShell } from "@/ui/role-shell"

export default async function AdminOpportunitiesPage() {
  await requirePagePermission("opportunities.manage")
  const [rows, categories] = await Promise.all([listAdminOpportunities(), manageCategories.list()])
  return (
    <RoleShell title="Opportunity queue">
      <AdminOpportunitiesManager
        initialRows={rows.map((row) => ({
          id: row.id,
          title: row.title,
          description: row.description,
          location: row.location,
          categorySlug: row.categorySlug,
          status: row.status,
          deadline: row.deadline.toISOString(),
          isCentreOwned: row.centreOwned,
        }))}
        categories={categories.map((cat) => ({ slug: cat.slug, name: cat.name }))}
      />
    </RoleShell>
  )
}
