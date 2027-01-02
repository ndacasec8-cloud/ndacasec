import { requirePagePermission } from "@/server/auth/page-guards"
import { AdminMigrationManager } from "@/ui/admin-migration-manager"
import { RoleShell } from "@/ui/role-shell"

export default async function AdminMigrationPage() {
  await requirePagePermission("users.manage")
  return (
    <RoleShell
      title="Data migration"
      description="Bring in students, graduates, employers or opportunities from a spreadsheet. Download the template first, then paste or upload the rows."
    >
      <AdminMigrationManager />
    </RoleShell>
  )
}
