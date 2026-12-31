import Link from "next/link"
import { requirePagePermission } from "@/server/auth/page-guards"
import { listAdminApplications } from "@/server/services/recruitment"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function AdminApplicationsPage() {
  await requirePagePermission("applications.oversee")
  const inbox = await listAdminApplications({})
  return (
    <RoleShell title="Application oversight">
      <Table headers={["Applicant", "Opportunity", "Status", "Submitted"]}>
        {inbox.rows.map((row) => (
          <tr key={row.id} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3">
              <Link href={`/applications/${row.id}`} className="underline">
                {row.fullName}
              </Link>
            </td>
            <td className="px-3 py-3">{row.title}</td>
            <td className="px-3 py-3">{row.status.replaceAll("_", " ")}</td>
            <td className="px-3 py-3">{row.submittedAt.toISOString()}</td>
          </tr>
        ))}
      </Table>
    </RoleShell>
  )
}
