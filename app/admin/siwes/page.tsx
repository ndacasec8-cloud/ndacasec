import { requirePageRole } from "@/server/auth/page-guards"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { searchSiwes } from "@/server/services/siwes"
import { AdminSiwesManager } from "@/ui/admin-siwes-manager"
import { RoleShell } from "@/ui/role-shell"

export default async function AdminSiwesPage() {
  const session = await requirePageRole(["casec_admin"])
  const [rows, school] = await Promise.all([
    searchSiwes({ actor: session.account }),
    getLiveSchoolConfig(),
  ])
  return (
    <RoleShell title="Industrial training queue">
      <AdminSiwesManager
        initialRows={rows.map((row) => ({
          id: row.id,
          fullName: row.fullName,
          organisationName: row.organisationName,
          department: row.department,
          sessionLabel: row.sessionLabel,
          status: row.status,
        }))}
        departments={school.departments}
      />
    </RoleShell>
  )
}
