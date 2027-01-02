import { requirePagePermission } from "@/server/auth/page-guards"
import { listNewsletterSubscribers } from "@/server/services/newsletter"
import { RoleShell } from "@/ui/role-shell"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

export default async function AdminNewsletterPage() {
  await requirePagePermission("content.manage")
  const rows = await listNewsletterSubscribers()
  return (
    <RoleShell
      title="Newsletter"
      description="Compose and send newsletters to students, graduates, or employers."
    >
      <Table headers={["Email", "Status", "Confirmed"]}>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={3} className="px-4 py-6 text-center type-help">No subscribers yet.</td>
          </tr>
        ) : (
          rows.map((row) => (
            <tr key={row.id} className="border-t border-gray-200">
              <td className="px-4 py-3 text-sm">{row.email}</td>
              <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
              <td className="px-4 py-3 text-sm">{row.confirmedAt ? row.confirmedAt.toISOString().slice(0, 10) : "Waiting"}</td>
            </tr>
          ))
        )}
      </Table>
    </RoleShell>
  )
}
