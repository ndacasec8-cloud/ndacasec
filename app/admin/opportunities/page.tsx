import { listAdminOpportunities } from "@/server/services/opportunities"
import { ReviewActions } from "@/ui/review-actions"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function AdminOpportunitiesPage() {
  const rows = await listAdminOpportunities()
  return (
    <RoleShell title="Opportunity queue">
      <Table headers={["Title", "Status", "Deadline", "Decision"]}>
        {rows.map((row) => (
          <tr key={row.id} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3">{row.title}</td>
            <td className="px-3 py-3">{row.status}</td>
            <td className="px-3 py-3">{row.deadline.toISOString()}</td>
            <td className="px-3 py-3">
              {row.status === "pending_review" || row.status === "submitted" ? (
                <ReviewActions
                  endpoint={`/api/admin/opportunities/${row.id}`}
                  approveBody={{ decision: "approved" }}
                  rejectBody={{ decision: "rejected", reason: "Does not meet centre requirements" }}
                />
              ) : (
                "—"
              )}
            </td>
          </tr>
        ))}
      </Table>
    </RoleShell>
  )
}
