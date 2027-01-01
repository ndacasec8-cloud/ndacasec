import Link from "next/link"
import { Briefcase, Calendar, Inbox } from "lucide-react"
import { getPortalSession } from "@/server/auth/session"
import { listOwnApplications } from "@/server/services/applications"
import { listOwnBookings } from "@/server/services/counselling"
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
      <RoleShell title="Dashboard">
        <PendingVerification />
      </RoleShell>
    )
  }
  const [applications, bookings] = await Promise.all([
    listOwnApplications(session.account),
    listOwnBookings(session.account).catch(() => []),
  ])
  return (
    <RoleShell title="Dashboard">
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Welcome back, {session.account.fullName}!</h2>
            <p className="text-gray-500">Your graduate workspace is ready.</p>
          </div>
          <Link href="/alumni/profile" className="inline-flex min-h-11 items-center rounded-lg bg-[var(--color-primary)] px-4 text-sm font-semibold text-white">
            View Profile
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="My Applications" value={applications.length} icon={<Inbox size={20} aria-hidden="true" />} />
          <StatCard label="My Bookings" value={bookings.length} icon={<Calendar size={20} aria-hidden="true" />} />
          <StatCard label="Open roles" value="Jobs" icon={<Briefcase size={20} aria-hidden="true" />} />
        </div>
        <SectionCard title="Recent Applications" href="/applications">
          {applications.length === 0 ? (
            <p className="py-6 text-center text-gray-500">You haven&apos;t applied for any jobs yet.</p>
          ) : (
            <div className="space-y-3">
              {applications.slice(0, 3).map((application) => (
                <div key={application.id} className="flex items-center justify-between rounded-lg border border-gray-50 p-4">
                  <p className="font-semibold text-gray-900">{application.title}</p>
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
