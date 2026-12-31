import { requirePagePermission } from "@/server/auth/page-guards"
import { getSchoolConfig } from "@/server/config/school"
import { listOwnSiwes } from "@/server/services/siwes"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function SiwesPage() {
  const session = await requirePagePermission("siwes.self")
  const school = getSchoolConfig()
  const rows = await listOwnSiwes(session.account)
  return (
    <RoleShell title={school.industrialTrainingLabel}>
      <Table headers={["Organisation", "Status"]}>
        {rows.map((row) => (
          <tr key={row.id} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3">{row.organisationName}</td>
            <td className="px-3 py-3">{row.status.replaceAll("_", " ")}</td>
          </tr>
        ))}
      </Table>
    </RoleShell>
  )
}
