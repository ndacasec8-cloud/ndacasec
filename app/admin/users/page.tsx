import { searchAccounts } from "@/server/services/account-admin"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function AdminUsersPage() {
  const result = await searchAccounts({ page: 1, pageSize: 20 })
  return (
    <RoleShell title="Users">
      <Table headers={["Name", "Email", "Role", "Status"]}>
        {result.rows.map((row) => (
          <tr key={row.id} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3">{row.fullName}</td>
            <td className="px-3 py-3">{row.email}</td>
            <td className="px-3 py-3">{row.role}</td>
            <td className="px-3 py-3">{row.status}</td>
          </tr>
        ))}
      </Table>
    </RoleShell>
  )
}
