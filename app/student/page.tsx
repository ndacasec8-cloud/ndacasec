import { Briefcase, Calendar, CalendarDays, Inbox } from "lucide-react"
import { getPortalSession } from "@/server/auth/session"
import { listOwnApplications } from "@/server/services/applications"
import { listAnnouncements, listPublicEvents } from "@/server/services/content"
import { AnnouncementsPanel } from "@/ui/announcements-panel"
import { EventCard } from "@/ui/event-card"
import { formatDate, formatDateTime } from "@/ui/format"
import { listOwnBookings } from "@/server/services/counselling"
import { listPublicOpportunities } from "@/server/services/opportunities"
import { listRecommendations } from "@/server/services/recommendations"
import { Button } from "@/ui/button"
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
      <RoleShell
        title="Dashboard"
        description="Upload identity evidence so the centre can verify your account."
      >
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
  const announcements = await listAnnouncements("student").catch(() => [])

  return (
    <RoleShell
      title="Dashboard"
      description={`Welcome back, ${session.account.fullName}. Here is what needs your attention.`}
      actions={<Button href="/student/profile" variant="secondary">View profile</Button>}
    >
      <div className="space-y-8">
        <AnnouncementsPanel
          userKey={session.account.id}
          items={announcements.map((item) => ({
            id: item.id,
            title: item.title,
            body: item.body,
            createdAt: item.createdAt.toISOString(),
          }))}
        />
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
                <p className="type-help py-6 text-center">You haven&apos;t booked any counselling sessions yet.</p>
              ) : (
                <div className="space-y-3">
                  {bookings.slice(0, 3).map((booking) => (
                    <div key={booking.id} className="flex items-center justify-between rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-muted)] p-4">
                      <div>
                        <p className="font-semibold text-[var(--color-heading)]">{booking.purpose}</p>
                        <p className="type-help">{formatDateTime(booking.startsAt)}</p>
                      </div>
                      <StatusBadge status={booking.status} />
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
            <SectionCard title="Recent Applications" href="/applications">
              {applications.length === 0 ? (
                <p className="type-help py-6 text-center">You haven&apos;t applied for any jobs yet.</p>
              ) : (
                <div className="space-y-3">
                  {applications.slice(0, 3).map((application) => (
                    <div key={application.id} className="flex items-center justify-between rounded-[var(--radius)] border border-[var(--color-border)] p-4">
                      <div>
                        <p className="font-semibold text-[var(--color-heading)]">{application.title}</p>
                        <p className="type-help">Applied {formatDate(application.submittedAt)}</p>
                      </div>
                      <StatusBadge status={application.status} />
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
            <SectionCard title="Recommended Opportunities" href="/recommendations" action="Explore All">
              {recommendations.length === 0 ? (
                <p className="type-help py-6 text-center">No active opportunities matching your profile right now.</p>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {recommendations.slice(0, 4).map((row) => (
                    <JobCard
                      key={row.opportunityId}
                      href={`/opportunities/${row.opportunityId}`}
                      title={row.title}
                      organisation="Recommended"
                      location={row.location}
                      deadline={formatDate(row.deadline)}
                    />
                  ))}
                </div>
              )}
            </SectionCard>
          </div>
          <SectionCard title="Upcoming events" href="/events">
            {events.upcoming.length === 0 ? (
              <p className="type-help">No upcoming events scheduled.</p>
            ) : (
              <ul className="space-y-3">
                {events.upcoming.slice(0, 4).map((event) => (
                  <li key={event.id}>
                    <EventCard
                      id={event.id}
                      title={event.title}
                      startsAt={event.startsAt}
                      location={event.location}
                    />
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
