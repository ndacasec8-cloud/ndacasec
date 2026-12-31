import { requirePagePermission } from "@/server/auth/page-guards"
import { listAuditLogs } from "@/server/services/audit"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function AdminAuditPage() {
  await requirePagePermission("audit.read")
  const rows = await listAuditLogs(50, 0)
  return (
    <RoleShell title="Audit trail">
      <Table headers={["Time", "Action", "Entity", "Actor"]}>
        {rows.map((row) => (
          <tr key={row.id} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3">{row.occurredAt.toISOString()}</td>
            <td className="px-3 py-3">{row.action}</td>
            <td className="px-3 py-3">
              {row.entityType}
              {row.entityId ? ` · ${row.entityId}` : ""}
            </td>
            <td className="px-3 py-3">{row.actorAccountId ?? "system"}</td>
          </tr>
        ))}
      </Table>
    </RoleShell>
  )
}
