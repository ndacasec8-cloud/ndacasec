import { requirePageSession } from "@/server/auth/page-guards"
import { searchDirectory } from "@/server/services/alumni-campus"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function DirectoryPage() {
  const session = await requirePageSession()
  if (
    session.account.role !== "student" &&
    session.account.role !== "alumni" &&
    session.account.role !== "casec_admin"
  ) {
    return (
      <RoleShell title="Alumni directory">
        <p>The directory is available to signed-in students and alumni.</p>
      </RoleShell>
    )
  }
  const rows = await searchDirectory({ viewer: session.account })
  return (
    <RoleShell title="Alumni directory">
      <Table headers={["Name", "Department", "Year"]}>
        {rows.map((row) => (
          <tr key={row.accountId} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3">{row.fullName}</td>
            <td className="px-3 py-3">{row.department ?? "—"}</td>
            <td className="px-3 py-3">{row.graduationYear ?? "—"}</td>
          </tr>
        ))}
      </Table>
    </RoleShell>
  )
}
