import { listAdminOpportunities } from "@/server/services/opportunities"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function AdminOpportunitiesPage() {
  const rows = await listAdminOpportunities()
  return (
    <RoleShell title="Opportunity queue">
      <Table headers={["Title", "Status", "Deadline"]}>
        {rows.map((row) => (
          <tr key={row.id} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3">{row.title}</td>
            <td className="px-3 py-3">{row.status}</td>
            <td className="px-3 py-3">{row.deadline.toISOString()}</td>
          </tr>
        ))}
      </Table>
    </RoleShell>
  )
}
