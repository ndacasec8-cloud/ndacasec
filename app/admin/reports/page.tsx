import { requirePagePermission } from "@/server/auth/page-guards"
import { buildReport, REPORT_TITLES } from "@/server/services/reports"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function AdminReportsPage() {
  const session = await requirePagePermission("reports.read")
  const report = await buildReport(session.account, "applications")
  return (
    <RoleShell title="Reports">
      <ul className="mb-6 list-disc pl-5">
        {Object.entries(REPORT_TITLES).map(([key, title]) => (
          <li key={key}>
            {title}{" "}
            <a className="underline" href={`/api/reports?key=${key}&format=csv`}>
              CSV
            </a>{" "}
            <a className="underline" href={`/api/reports?key=${key}&format=pdf`}>
              PDF
            </a>
          </li>
        ))}
      </ul>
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
