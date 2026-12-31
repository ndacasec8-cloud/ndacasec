import { requirePagePermission } from "@/server/auth/page-guards"
import { listAdminEvents } from "@/server/services/content"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function AdminContentPage() {
  const session = await requirePagePermission("content.manage")
  const rows = await listAdminEvents(session.account)
  return (
    <RoleShell title="Content">
      <p>Publish events, resources, pages, and announcements from the content APIs.</p>
      <Table headers={["Event", "Status"]}>
        {rows.map((row) => (
          <tr key={row.id} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3">{row.title}</td>
            <td className="px-3 py-3">{row.status}</td>
          </tr>
        ))}
      </Table>
    </RoleShell>
  )
}
