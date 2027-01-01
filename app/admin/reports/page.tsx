import { requirePagePermission } from "@/server/auth/page-guards"
import { buildReport, REPORT_TITLES } from "@/server/services/reports"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function AdminReportsPage() {
  const session = await requirePagePermission("reports.read")
  const report = await buildReport(session.account, "applications")
  return (
    <RoleShell title="Reports">
      <div className="mb-6 grid gap-3 md:grid-cols-2">
        {Object.entries(REPORT_TITLES).map(([key, title]) => (
          <div key={key} className="flex items-center justify-between rounded border border-gray-200 bg-white px-4 py-3">
            <p className="text-sm font-medium text-gray-800">{title}</p>
            <div className="flex gap-3 text-sm font-medium text-[var(--color-primary)]">
              <a href={`/api/reports?key=${key}&format=csv`}>CSV</a>
              <a href={`/api/reports?key=${key}&format=pdf`}>PDF</a>
            </div>
          </div>
        ))}
      </div>
      <p>
        {report.title}: {report.total}
      </p>
      <Table headers={["Status", "Submitted"]}>
        {report.rows.map((row) => (
          <tr key={String(row.id)} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3">{String(row.status)}</td>
            <td className="px-3 py-3">{String(row.submittedAt)}</td>
          </tr>
        ))}
      </Table>
    </RoleShell>
  )
}
