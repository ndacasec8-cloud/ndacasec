import { requirePageSession } from "@/server/auth/page-guards"
import { getOwnMentorProfile } from "@/server/services/mentorship"
import { MentorProfileForm } from "@/ui/mentor-profile-form"
import { listNotificationHistory, listPreferences } from "@/server/services/notifications"
import { listOwnPrivacyRequests } from "@/server/services/privacy"
import { PrivacyRequests } from "@/ui/privacy-requests"
import Link from "next/link"
import { Pagination } from "@/ui/pagination"
import { buildHref, pageParam, type SearchParams } from "@/ui/query"
import { ChangePasswordForm } from "@/ui/change-password-form"
import { NotificationCentre } from "@/ui/notification-centre"
import { AvatarField } from "@/ui/avatar-field"
import { RoleShell } from "@/ui/role-shell"

export default async function AccountPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePageSession()
  const params = await searchParams
  const [history, preferences] = await Promise.all([
    listNotificationHistory(session.account.id, pageParam(params), 20),
    listPreferences(session.account.id),
  ])
  const privacy = await listOwnPrivacyRequests(session.account)
  const mentor = session.account.role === "counsellor" ? await getOwnMentorProfile(session.account) : null
  return (
    <RoleShell
      title="Account"
      description="Your sign-in details, password, and notification preferences."
    >
      <AvatarField
        accountId={session.account.id}
        name={session.account.fullName}
        ready={session.account.avatarStatus === "ready"}
        version={session.account.avatarUpdatedAt?.getTime() ?? null}
      />
      <p>
        Signed in as {session.account.fullName} ({session.account.email}).
      </p>
      {mentor ? <MentorProfileForm initial={mentor} /> : null}
      <p className="mt-3">
        <Link href="/account/enquiries" className="font-medium text-[var(--color-link)] underline">
          My enquiries
        </Link>
      </p>
      <h2 className="mt-8 text-2xl font-semibold">Change password</h2>
      <ChangePasswordForm />
      <div className="mt-10" id="notifications">
        <NotificationCentre initialRows={history.rows} initialPreferences={preferences} page={history.page} />
        <Pagination
          page={history.page}
          pageSize={history.pageSize}
          total={history.total}
          noun={{ one: "notification", many: "notifications" }}
          hrefFor={(page) => buildHref("/account", { page })}
        />
      </div>
      <PrivacyRequests
        initialRows={privacy.map((row) => ({
          id: row.id,
          kind: row.kind,
          status: row.status,
          details: row.details,
          createdAt: row.createdAt.toISOString(),
        }))}
      />
    </RoleShell>
  )
}
