import { requirePagePermission } from "@/server/auth/page-guards"
import { listClinicQueue } from "@/server/services/clinic"
import { formatDateTime } from "@/ui/format"
import { RoleShell } from "@/ui/role-shell"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

export default async function CounsellorClinicPage() {
  const session = await requirePagePermission("clinic.review")
  const rows = await listClinicQueue(session.account)
  return (
    <RoleShell title="CV clinic queue">
      <Table headers={["Status", "Submitted"]}>
        {rows.map((row) => (
          <tr key={row.id} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3"><StatusBadge status={row.status} /></td>
            <td className="px-3 py-3">{formatDateTime(row.createdAt)}</td>
          </tr>
        ))}
      </Table>
    </RoleShell>
  )
}
