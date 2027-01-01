import { searchEmployers } from "@/server/services/employers"
import { ReviewActions } from "@/ui/review-actions"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function AdminEmployersPage() {
  const result = await searchEmployers({ page: 1, pageSize: 50 })
  return (
    <RoleShell title="Employers">
      <Table headers={["Name", "CAC", "Status", "Industry", "Decision"]}>
        {result.rows.map((row) => (
          <tr key={row.id} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3">{row.name}</td>
            <td className="px-3 py-3">{row.cacNumber}</td>
            <td className="px-3 py-3">{row.status}</td>
            <td className="px-3 py-3">{row.industry ?? "—"}</td>
            <td className="px-3 py-3">
              {row.status === "pending_review" ? (
                <ReviewActions
                  endpoint={`/api/admin/employers/${row.id}`}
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
