import { requirePagePermission } from "@/server/auth/page-guards"
import { listAdminSeasons, listApprovedSeasonEmployers } from "@/server/services/seasons"
import { AdminSeasonsManager } from "@/ui/admin-seasons-manager"
import { RoleShell } from "@/ui/role-shell"

export default async function AdminSeasonsPage() {
  const session = await requirePagePermission("opportunities.manage")
  const [rows, employers] = await Promise.all([
    listAdminSeasons(session.account),
    listApprovedSeasonEmployers(session.account),
  ])
  return (
    <RoleShell
      title="Graduate-trainee seasons"
      description="Graduate-trainee seasons and the employers and opportunities attached to each one."
    >
      <AdminSeasonsManager
        employers={employers}
        initialRows={rows.map((row) => ({
          id: row.id,
          name: row.name,
          status: row.status,
          startsAt: row.startsAt.toISOString(),
          endsAt: row.endsAt.toISOString(),
        }))}
      />
    </RoleShell>
  )
}
