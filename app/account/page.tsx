import { requirePageSession } from "@/server/auth/page-guards"
import { listNotifications, listPreferences } from "@/server/services/notifications"
import { ChangePasswordForm } from "@/ui/change-password-form"
import { NotificationCentre } from "@/ui/notification-centre"
import { RoleShell } from "@/ui/role-shell"

export default async function AccountPage() {
  const session = await requirePageSession()
  const [rows, preferences] = await Promise.all([
    listNotifications(session.account.id),
    listPreferences(session.account.id),
  ])
  return (
    <RoleShell title="Account">
      <p>
        Signed in as {session.account.fullName} ({session.account.email}).
      </p>
      <h2 className="mt-8 text-2xl font-semibold">Change password</h2>
      <ChangePasswordForm />
      <div className="mt-10">
        <NotificationCentre initialRows={rows} initialPreferences={preferences} />
      </div>
    </RoleShell>
  )
}
