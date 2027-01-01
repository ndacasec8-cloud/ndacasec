import { requirePagePermission } from "@/server/auth/page-guards"
import { searchAccounts } from "@/server/services/account-admin"
import { RoleShell } from "@/ui/role-shell"
import { UsersManager } from "@/ui/users-manager"

export default async function AdminUsersPage() {
  const session = await requirePagePermission("users.manage")
  const result = await searchAccounts({ page: 1, pageSize: 20 })
  return (
    <RoleShell title="Users">
      <UsersManager
        initialRows={result.rows.map((row) => ({
          id: row.id,
          fullName: row.fullName,
          email: row.email,
          role: row.role,
          status: row.status,
          matricNumber: row.matricNumber,
          department: row.department,
          level: row.level,
          createdAt: row.createdAt.toISOString(),
        }))}
        initialTotal={result.total}
        canManageRoles={session.account.role === "system_admin"}
      />
    </RoleShell>
  )
}
