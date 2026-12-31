import { getSchoolConfig } from "@/server/config/school"
import { searchProfiles } from "@/server/services/profiles"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function AdminProfilesPage() {
  const school = getSchoolConfig()
  const result = await searchProfiles({ page: 1, pageSize: 20 })
  return (
    <RoleShell title="Profiles">
      <p>Campus departments come from the school overlay, including {school.departments[0]}.</p>
      <Table headers={["Name", "Role", "Department", "Status", "Completeness"]}>
        {result.rows.map((row) => (
          <tr key={row.accountId} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3">{row.fullName}</td>
            <td className="px-3 py-3">{row.role}</td>
            <td className="px-3 py-3">{row.department ?? "—"}</td>
            <td className="px-3 py-3">{row.status}</td>
            <td className="px-3 py-3">{row.completeness}%</td>
          </tr>
        ))}
      </Table>
    </RoleShell>
  )
}
