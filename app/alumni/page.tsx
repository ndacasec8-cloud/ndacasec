import { Briefcase, Calendar, Inbox } from "lucide-react"
import { getPortalSession } from "@/server/auth/session"
import { listOwnApplications } from "@/server/services/applications"
import { listOwnBookings } from "@/server/services/counselling"
import { Button } from "@/ui/button"
import { PendingVerification } from "@/ui/pending-verification"
import { RoleShell } from "@/ui/role-shell"
import { SectionCard } from "@/ui/section-card"
import { StatCard } from "@/ui/stat-card"
import { StatusBadge } from "@/ui/status-badge"

export default async function AlumniHomePage() {
  const session = await getPortalSession()
  const pending =
    session?.account.status === "pending_verification" || session?.account.status === "rejected"
  if (!session || pending) {
    return (
      <RoleShell
        title="Dashboard"
        description="Upload identity evidence so the centre can verify your account."
      >
        <PendingVerification />
      </RoleShell>
    )
  }
  const [applications, bookings] = await Promise.all([
    listOwnApplications(session.account),
    listOwnBookings(session.account).catch(() => []),
  ])
  return (
    <RoleShell
      title="Dashboard"
      description={`Welcome back, ${session.account.fullName}. Your graduate workspace is ready.`}
      actions={<Button href="/alumni/profile" variant="secondary">View profile</Button>}
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="My Applications" value={applications.length} icon={<Inbox size={20} aria-hidden="true" />} />
          <StatCard label="My Bookings" value={bookings.length} icon={<Calendar size={20} aria-hidden="true" />} />
          <StatCard label="Open roles" value="Jobs" href="/opportunities" icon={<Briefcase size={20} aria-hidden="true" />} />
        </div>
        <SectionCard title="Recent Applications" href="/applications">
          {applications.length === 0 ? (
            <p className="type-help py-6 text-center">You haven&apos;t applied for any jobs yet.</p>
          ) : (
            <div className="space-y-3">
              {applications.slice(0, 3).map((application) => (
                <div key={application.id} className="flex items-center justify-between rounded-[var(--radius)] border border-[var(--color-border)] p-4">
                  <p className="font-semibold text-[var(--color-heading)]">{application.title}</p>
                  <StatusBadge status={application.status} />
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </RoleShell>
  )
}
