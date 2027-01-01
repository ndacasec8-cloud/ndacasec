import { requirePagePermission } from "@/server/auth/page-guards"
import { listAuditLogs } from "@/server/services/audit"
import { AuditViewer } from "@/ui/audit-viewer"
import { RoleShell } from "@/ui/role-shell"

export default async function AdminAuditPage() {
  await requirePagePermission("audit.read")
  const rows = await listAuditLogs(50, 0)
  return (
    <RoleShell title="Audit trail">
      <AuditViewer
        initialRows={rows.map((row) => ({
          ...row,
          occurredAt: row.occurredAt.toISOString(),
        }))}
      />
    </RoleShell>
  )
}
