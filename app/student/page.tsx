import Link from "next/link"
import { Briefcase, Calendar, CalendarDays, Inbox } from "lucide-react"
import { getPortalSession } from "@/server/auth/session"
import { listOwnApplications } from "@/server/services/applications"
import { listPublicEvents } from "@/server/services/content"
import { listOwnBookings } from "@/server/services/counselling"
import { listPublicOpportunities } from "@/server/services/opportunities"
import { listRecommendations } from "@/server/services/recommendations"
import { JobCard } from "@/ui/job-card"
import { PendingVerification } from "@/ui/pending-verification"
import { RoleShell } from "@/ui/role-shell"
import { SectionCard } from "@/ui/section-card"
import { StatCard } from "@/ui/stat-card"
import { StatusBadge } from "@/ui/status-badge"

export default async function StudentHomePage() {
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

  const [applications, bookings, events, opportunities, recommendations] = await Promise.all([
    listOwnApplications(session.account),
    listOwnBookings(session.account),
    listPublicEvents(),
    listPublicOpportunities({ page: 1, pageSize: 1 }),
    listRecommendations(session.account),
  ])

  return (
    <RoleShell title="Dashboard">
      <div className="space-y-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Welcome back, {session.account.fullName}!</h2>
            <p className="text-gray-500">Your career journey is looking great. Here&apos;s what&apos;s happening.</p>
          </div>
          <Link href="/student/profile" className="inline-flex min-h-11 items-center rounded-lg bg-[var(--color-primary)] px-4 text-sm font-semibold text-white">
            View Profile
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="space-y-8 lg:col-span-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <StatCard label="Available Jobs" value={opportunities.total} icon={<Briefcase size={20} aria-hidden="true" />} />
              <StatCard label="Upcoming Events" value={events.upcoming.length} icon={<CalendarDays size={20} aria-hidden="true" />} />
              <StatCard label="My Bookings" value={bookings.length} icon={<Calendar size={20} aria-hidden="true" />} />
              <StatCard label="My Applications" value={applications.length} icon={<Inbox size={20} aria-hidden="true" />} />
            </div>
            <SectionCard title="Recent Appointments" href="/counselling">
              {bookings.length === 0 ? (
                <p className="py-6 text-center text-gray-500">You haven&apos;t booked any counselling sessions yet.</p>
              ) : (
                <div className="space-y-3">
                  {bookings.slice(0, 3).map((booking) => (
                    <div key={booking.id} className="flex items-center justify-between rounded-lg border border-gray-100 bg-gray-50 p-4">
                      <div>
                        <p className="font-semibold text-gray-900">{booking.purpose}</p>
                        <p className="text-sm text-gray-500">{booking.startsAt.toISOString().slice(0, 16).replace("T", " ")}</p>
                      </div>
                      <StatusBadge status={booking.status} />
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
            <SectionCard title="Recent Applications" href="/applications">
              {applications.length === 0 ? (
                <p className="py-6 text-center text-gray-500">You haven&apos;t applied for any jobs yet.</p>
              ) : (
                <div className="space-y-3">
                  {applications.slice(0, 3).map((application) => (
                    <div key={application.id} className="flex items-center justify-between rounded-lg border border-gray-50 p-4">
                      <div>
                        <p className="font-semibold text-gray-900">{application.title}</p>
                        <p className="text-xs text-gray-500">Applied {application.submittedAt.toISOString().slice(0, 10)}</p>
                      </div>
                      <StatusBadge status={application.status} />
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
            <SectionCard title="Recommended Opportunities" href="/recommendations" action="Explore All">
              {recommendations.length === 0 ? (
                <p className="py-6 text-center text-gray-500">No active opportunities matching your profile right now.</p>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {recommendations.slice(0, 4).map((row) => (
                    <JobCard
                      key={row.opportunityId}
                      href={`/opportunities/${row.opportunityId}`}
                      title={row.title}
                      organisation="Recommended"
                      location={row.location}
                      deadline={row.deadline.toISOString().slice(0, 10)}
                    />
                  ))}
                </div>
              )}
            </SectionCard>
          </div>
          <SectionCard title="Upcoming events" href="/events">
            {events.upcoming.length === 0 ? (
              <p className="text-sm text-gray-500">No upcoming events scheduled.</p>
            ) : (
              <ul className="space-y-3">
                {events.upcoming.slice(0, 4).map((event) => (
                  <li key={event.id} className="rounded-lg border border-gray-100 p-3">
                    <p className="font-semibold text-gray-900">{event.title}</p>
                    <p className="text-xs text-gray-500">{event.startsAt.toISOString().slice(0, 10)}</p>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>
      </div>
    </RoleShell>
  )
}
