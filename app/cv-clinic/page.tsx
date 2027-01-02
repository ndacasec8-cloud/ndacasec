import { requirePagePermission } from "@/server/auth/page-guards"
import { listOwnClinicCases } from "@/server/services/clinic"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function CvClinicPage() {
  const session = await requirePagePermission("clinic.self")
  const rows = await listOwnClinicCases(session.account)
  return (
    <RoleShell
      title="CV clinic"
      description="Submit your CV for clinic feedback."
    >
      <Table headers={["Status", "Submitted"]}>
        {rows.map((row) => (
          <tr key={row.id} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3">{row.status.replaceAll("_", " ")}</td>
            <td className="px-3 py-3">{row.createdAt.toISOString()}</td>
          </tr>
        ))}
      </Table>
    </RoleShell>
  )
}
