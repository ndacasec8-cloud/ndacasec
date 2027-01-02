import { requirePagePermission } from "@/server/auth/page-guards"
import { listAdminApplications } from "@/server/services/recruitment"
import { AdminApplicationsManager } from "@/ui/admin-applications-manager"
import { RoleShell } from "@/ui/role-shell"

export default async function AdminApplicationsPage() {
  await requirePagePermission("applications.oversee")
  const inbox = await listAdminApplications({})
  return (
    <RoleShell title="Application oversight">
      <AdminApplicationsManager
        initialRows={inbox.rows.map((row) => ({
          id: row.id,
          opportunityId: row.opportunityId,
          fullName: row.fullName,
          title: row.title,
          status: row.status,
          submittedAt: row.submittedAt.toISOString(),
        }))}
      />
    </RoleShell>
  )
}
