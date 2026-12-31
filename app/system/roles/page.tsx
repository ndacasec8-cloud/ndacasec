import { listPermissionsForRole } from "@/server/services/accounts"
import { RoleShell } from "@/ui/role-shell"
import { RolesForm } from "@/ui/roles-form"

export default async function SystemRolesPage() {
  const permissions = await listPermissionsForRole("student")
  return (
    <RoleShell title="Roles and permissions">
      <RolesForm initialPermissions={permissions} />
    </RoleShell>
  )
}
