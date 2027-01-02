import { requirePagePermission } from "@/server/auth/page-guards"
import { AdminMigrationManager } from "@/ui/admin-migration-manager"
import { StudentAdminNav } from "@/ui/admin-section-nav"
import { PageIntro } from "@/ui/page-intro"
import { RoleShell } from "@/ui/role-shell"

export default async function AdminMigrationPage() {
  await requirePagePermission("users.manage")
  return (
    <RoleShell title="Data migration">
      <StudentAdminNav current="/admin/migration" />
      <PageIntro>
        Bring in students, graduates, employers or opportunities from a spreadsheet. Download the template first, then paste or upload the rows. Rejected rows are listed so you can correct them.
      </PageIntro>
      <AdminMigrationManager />
    </RoleShell>
  )
}
