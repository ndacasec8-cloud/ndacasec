import { listPendingCases } from "@/server/services/verification"
import { ReviewActions } from "@/ui/review-actions"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function AdminVerificationPage() {
  const cases = await listPendingCases()
  return (
    <RoleShell title="Verification queue">
      <Table headers={["Case", "Account", "Kind", "Evidence", "Decision"]}>
        {cases.map((row) => (
          <tr key={row.id} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3">{row.id}</td>
            <td className="px-3 py-3">{row.accountId}</td>
            <td className="px-3 py-3">{row.kind}</td>
            <td className="px-3 py-3">{row.evidenceDocumentId ?? "None"}</td>
            <td className="px-3 py-3">
              <ReviewActions
                endpoint={`/api/admin/verification/${row.id}`}
                approveBody={{ decision: "approved" }}
                rejectBody={{ decision: "rejected", reason: "Evidence was not sufficient" }}
              />
            </td>
          </tr>
        ))}
      </Table>
    </RoleShell>
  )
}
