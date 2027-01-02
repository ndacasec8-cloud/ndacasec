import { requirePagePermission } from "@/server/auth/page-guards"
import { listNewsletterSubscribers } from "@/server/services/newsletter"
import { PageIntro } from "@/ui/page-intro"
import { RoleShell } from "@/ui/role-shell"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

export default async function AdminNewsletterPage() {
  await requirePagePermission("content.manage")
  const rows = await listNewsletterSubscribers()
  return (
    <RoleShell title="Newsletter">
      <PageIntro
        action={
          <a href="/api/admin/newsletter?format=csv" className="inline-flex min-h-11 items-center text-sm font-medium text-[var(--color-primary)] underline">
            Download the list
          </a>
        }
      >
        People who asked for career updates. A subscription counts only after they confirm the email.
      </PageIntro>
      <Table headers={["Email", "Status", "Confirmed"]}>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={3} className="px-4 py-6 text-center text-sm text-gray-500">No subscribers yet.</td>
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
