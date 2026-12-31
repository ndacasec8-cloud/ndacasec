import Link from "next/link"
import { requirePageRole } from "@/server/auth/page-guards"
import { listOpportunityApplications } from "@/server/services/recruitment"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function EmployerInboxPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await requirePageRole(["employer"])
  const { id } = await params
  const inbox = await listOpportunityApplications({
    actor: session.account,
    opportunityId: id,
  })
  return (
    <RoleShell title="Applications">
      <p>
        <a
          className="underline"
          href={`/api/employer/opportunities/${id}/applications?export=csv`}
        >
          Export CSV
        </a>
      </p>
      <Table headers={["Applicant", "Department", "Status", "Submitted"]}>
        {inbox.rows.map((row) => (
          <tr key={row.id} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3">
              <Link href={`/applications/${row.id}`} className="underline">
                {row.fullName}
              </Link>
            </td>
            <td className="px-3 py-3">{row.department ?? "—"}</td>
            <td className="px-3 py-3">{row.status.replaceAll("_", " ")}</td>
            <td className="px-3 py-3">{row.submittedAt.toISOString()}</td>
          </tr>
        ))}
      </Table>
    </RoleShell>
  )
}
