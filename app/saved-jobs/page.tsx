import Link from "next/link"
import { requirePagePermission } from "@/server/auth/page-guards"
import { listSavedOpportunities } from "@/server/services/saved-jobs"
import { Button } from "@/ui/button"
import { formatDate } from "@/ui/format"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function SavedJobsPage() {
  const session = await requirePagePermission("opportunity.read_open")
  const rows = await listSavedOpportunities(session.account)
  return (
    <RoleShell
      title="Saved jobs"
      description="Opportunities you have saved to review later."
    >
      <Table headers={["Opportunity", "Deadline", "Status"]}>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={3} className="px-3 py-6 text-center type-help">
              No saved jobs yet.{" "}
              <Button href="/opportunities" className="mt-3">
                Browse opportunities
              </Button>
            </td>
          </tr>
        ) : (
          rows.map((row) => (
            <tr key={row.id} className="border-t border-[var(--color-border)]">
              <td className="px-3 py-3">
                <Link href={`/opportunities/${row.opportunityId}`} className="underline">
                  {row.title}
                </Link>
              </td>
              <td className="px-3 py-3">{formatDate(row.deadline)}</td>
              <td className="px-3 py-3">{row.status}</td>
            </tr>
          ))
        )}
      </Table>
    </RoleShell>
  )
}
