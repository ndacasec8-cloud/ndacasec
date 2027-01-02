import { requirePagePermission } from "@/server/auth/page-guards"
import { listOwnCvs } from "@/server/services/cvs"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function CvBuilderPage() {
  const session = await requirePagePermission("cv.self")
  const rows = await listOwnCvs(session.account)
  return (
    <RoleShell
      title="CV builder"
      description="Build and update your CV for centre review."
    >
      <Table headers={["Title", "Template", "Default"]}>
        {rows.map((row) => (
          <tr key={row.id} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3">{row.title}</td>
            <td className="px-3 py-3">{row.template}</td>
            <td className="px-3 py-3">{row.isDefault ? "Yes" : "No"}</td>
          </tr>
        ))}
      </Table>
    </RoleShell>
  )
}
