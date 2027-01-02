import Link from "next/link"
import { requirePagePermission } from "@/server/auth/page-guards"
import { listOwnApplications } from "@/server/services/applications"
import { Button } from "@/ui/button"
import { formatDate } from "@/ui/format"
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
        {rows.length === 0 ? (
          <tr>
            <td colSpan={3} className="px-3 py-6 text-center type-help">
              No applications yet.{" "}
              <Button href="/opportunities" className="mt-3">
                Browse opportunities
              </Button>
            </td>
          </tr>
        ) : (
          rows.map((row) => (
            <tr key={row.id} className="border-t border-[var(--color-border)]">
              <td className="px-3 py-3">
                <Link href={`/applications/${row.id}`} className="underline">
                  {row.title}
                </Link>
              </td>
              <td className="px-3 py-3">{row.status.replaceAll("_", " ")}</td>
              <td className="px-3 py-3">{formatDate(row.submittedAt)}</td>
            </tr>
          ))
        )}
      </Table>
    </RoleShell>
  )
}
