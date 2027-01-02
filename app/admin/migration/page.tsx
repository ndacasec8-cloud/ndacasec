import { requirePageRole } from "@/server/auth/page-guards"
import { AdminMigrationManager } from "@/ui/admin-migration-manager"
import { RoleShell } from "@/ui/role-shell"

export default async function AdminMigrationPage() {
  await requirePageRole(["casec_admin"])
  return (
    <RoleShell title="Data migration">
      <AdminMigrationManager />
    </RoleShell>
  )
}
