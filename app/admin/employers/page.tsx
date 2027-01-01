import { requirePagePermission } from "@/server/auth/page-guards"
import { searchEmployers } from "@/server/services/employers"
import { EmployersManager } from "@/ui/employers-manager"
import { RoleShell } from "@/ui/role-shell"

export default async function AdminEmployersPage() {
  await requirePagePermission("employers.manage")
  const result = await searchEmployers({ page: 1, pageSize: 50 })
  return (
    <RoleShell title="Employers">
      <EmployersManager
        initialRows={result.rows.map((row) => ({
          id: row.id,
          name: row.name,
          cacNumber: row.cacNumber,
          status: row.status,
          industry: row.industry,
          contactPerson: row.contactPerson,
          officialEmail: row.officialEmail,
          documents: row.documents,
        }))}
      />
    </RoleShell>
  )
}
