import Link from "next/link"
import { requirePageRole } from "@/server/auth/page-guards"
import { listOwnOpportunities } from "@/server/services/opportunities"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function EmployerOpportunitiesPage() {
  const session = await requirePageRole(["employer"])
  const rows = await listOwnOpportunities(session.account)
  return (
    <RoleShell title="Your opportunities">
      <Table headers={["Title", "Status", "Deadline"]}>
        {rows.map((row) => (
          <tr key={row.id} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3">
              <Link href={`/employer/opportunities/${row.id}/applications`} className="underline">
                {row.title}
              </Link>
            </td>
            <td className="px-3 py-3">{row.status}</td>
            <td className="px-3 py-3">{row.deadline.toISOString()}</td>
          </tr>
        ))}
      </Table>
    </RoleShell>
  )
}
