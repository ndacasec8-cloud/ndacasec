import { requirePageSession } from "@/server/auth/page-guards"
import { listNotificationHistory, listPreferences } from "@/server/services/notifications"
import { Pagination } from "@/ui/pagination"
import { buildHref, pageParam, type SearchParams } from "@/ui/query"
import { ChangePasswordForm } from "@/ui/change-password-form"
import { NotificationCentre } from "@/ui/notification-centre"
import { RoleShell } from "@/ui/role-shell"

export default async function AccountPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePageSession()
  const params = await searchParams
  const [history, preferences] = await Promise.all([
    listNotificationHistory(session.account.id, pageParam(params), 20),
    listPreferences(session.account.id),
  ])
  return (
    <RoleShell
      title="Account"
      description="Your sign-in details, password, and notification preferences."
    >
      <p>
        Signed in as {session.account.fullName} ({session.account.email}).
      </p>
      <h2 className="mt-8 text-2xl font-semibold">Change password</h2>
      <ChangePasswordForm />
      <div className="mt-10">
        <NotificationCentre initialRows={history.rows} initialPreferences={preferences} page={history.page} />
        <Pagination
          page={history.page}
          pageSize={history.pageSize}
          total={history.total}
          noun={{ one: "notification", many: "notifications" }}
          hrefFor={(page) => buildHref("/account", { page })}
        />
      </div>
    </RoleShell>
  )
}
