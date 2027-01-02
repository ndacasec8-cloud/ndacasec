import Link from "next/link"
import { requirePagePermission } from "@/server/auth/page-guards"
import { listOwnApplications } from "@/server/services/applications"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function OwnApplicationsPage() {
  const session = await requirePagePermission("application.self")
  const rows = await listOwnApplications(session.account)
  return (
    <RoleShell
      title="Your applications"
      description="Applications you have submitted and their current status."
    >
      <Table headers={["Opportunity", "Status", "Submitted"]}>
        {rows.map((row) => (
          <tr key={row.id} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3">
              <Link href={`/applications/${row.id}`} className="underline">
                {row.title}
              </Link>
            </td>
            <td className="px-3 py-3">{row.status.replaceAll("_", " ")}</td>
            <td className="px-3 py-3">{row.submittedAt.toISOString()}</td>
          </tr>
        ))}
      </Table>
    </RoleShell>
  )
}
