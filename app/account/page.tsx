import { requirePageSession } from "@/server/auth/page-guards"
import { ChangePasswordForm } from "@/ui/change-password-form"
import { RoleShell } from "@/ui/role-shell"

export default async function AccountPage() {
  const session = await requirePageSession()
  return (
    <RoleShell title="Account">
      <p>
        Signed in as {session.account.fullName} ({session.account.email}).
      </p>
      <h2 className="mt-8 text-2xl font-semibold">Change password</h2>
      <ChangePasswordForm />
    </RoleShell>
  )
}
