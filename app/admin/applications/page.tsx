import { requirePagePermission } from "@/server/auth/page-guards"
import { listAdminApplications } from "@/server/services/recruitment"
import { getSetting } from "@/server/services/settings"
import { AdminApplicationsManager } from "@/ui/admin-applications-manager"
import { RoleShell } from "@/ui/role-shell"

export default async function AdminApplicationsPage() {
  await requirePagePermission("applications.oversee")
  const [inbox, statusLabels] = await Promise.all([listAdminApplications({}), getSetting("applicationStatusLabels")])
  const labels =
    statusLabels && typeof statusLabels === "object" && !Array.isArray(statusLabels)
      ? (statusLabels as Record<string, string>)
      : {}
  return (
    <RoleShell title="Application oversight">
      <AdminApplicationsManager
        statusLabels={labels}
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
