import Link from "next/link"
import { Briefcase, Calendar, CalendarDays, Inbox } from "lucide-react"
import { getPortalSession } from "@/server/auth/session"
import { getSchoolConfig } from "@/server/config/school"
import { listOwnApplications } from "@/server/services/applications"
import { listOwnBookings } from "@/server/services/counselling"
import { listPublicEvents } from "@/server/services/content"
import { listPublicOpportunities } from "@/server/services/opportunities"
import { PendingVerification } from "@/ui/pending-verification"
import { RoleShell } from "@/ui/role-shell"
import { StatCard } from "@/ui/stat-card"

export default async function StudentHomePage() {
  const school = getSchoolConfig()
  const session = await getPortalSession()
  const pending =
    session?.account.status === "pending_verification" || session?.account.status === "rejected"
  const [applications, bookings, events, opportunities] = pending || !session
    ? [[], [], { upcoming: [] }, { rows: [] }]
    : await Promise.all([
        listOwnApplications(session.account),
        listOwnBookings(session.account),
        listPublicEvents(),
        listPublicOpportunities({ page: 1, pageSize: 4 }),
      ])

  return (
    <RoleShell title={school.dashboard.studentTitle}>
      {pending ? (
        <PendingVerification />
      ) : (
        <div className="space-y-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                Welcome back, {session?.account.fullName ?? "Student"}!
              </h2>
              <p className="text-gray-500">Your career journey is looking great. Here&apos;s what&apos;s happening.</p>
            </div>
            <Link
              href="/student/profile"
              className="inline-flex min-h-11 items-center rounded-lg bg-[var(--color-primary)] px-4 text-sm font-semibold text-white"
            >
              View Profile
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <StatCard label="Available Jobs" value={opportunities.rows.length} icon={<Briefcase size={20} aria-hidden="true" />} />
            <StatCard label="Upcoming Events" value={events.upcoming.length} icon={<CalendarDays size={20} aria-hidden="true" />} />
            <StatCard label="My Bookings" value={bookings.length} icon={<Calendar size={20} aria-hidden="true" />} />
            <StatCard label="My Applications" value={applications.length} icon={<Inbox size={20} aria-hidden="true" />} />
          </div>
          <p className="text-sm">
            <Link href="/recommendations" className="font-semibold text-[var(--color-primary)]">Recommendations</Link>
            {" · "}
            <Link href="/saved-jobs" className="font-semibold text-[var(--color-primary)]">Saved jobs</Link>
            {" · "}
            <Link href="/siwes" className="font-semibold text-[var(--color-primary)]">Industrial training</Link>
            {" · "}
            <Link href="/cv" className="font-semibold text-[var(--color-primary)]">RUN-LAS Forms</Link>
          </p>
        </div>
      )}
    </RoleShell>
  )
}
