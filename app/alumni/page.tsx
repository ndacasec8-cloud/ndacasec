import { Briefcase, Calendar, Inbox } from "lucide-react"
import { getPortalSession } from "@/server/auth/session"
import { listOwnApplications } from "@/server/services/applications"
import { listAnnouncements, listPublicEvents } from "@/server/services/content"
import { listOwnBookings } from "@/server/services/counselling"
import { listMentoringRequests, listOwnOutcomeSurveys } from "@/server/services/alumni-campus"
import { listRecommendations } from "@/server/services/recommendations"
import { getSetting } from "@/server/services/settings"
import { AnnouncementsPanel } from "@/ui/announcements-panel"
import { Button } from "@/ui/button"
import { EventCard } from "@/ui/event-card"
import { PendingVerification } from "@/ui/pending-verification"
import { RoleShell } from "@/ui/role-shell"
import { SectionCard } from "@/ui/section-card"
import { StatCard } from "@/ui/stat-card"

export default async function AlumniHomePage() {
  const session = await getPortalSession()
  const pending =
    session?.account.status === "pending_verification" || session?.account.status === "rejected"
  if (!session || pending) {
    return (
      <RoleShell title="Dashboard" description="Upload identity evidence so the centre can verify your account.">
        <PendingVerification />
      </RoleShell>
    )
  }
  const alumniCounsellingEnabled = await getSetting("alumniCounsellingEnabled")
  const [applications, bookings, events, recommendations, surveys, mentoring, announcements] = await Promise.all([
    listOwnApplications(session.account),
    alumniCounsellingEnabled ? listOwnBookings(session.account).catch(() => []) : Promise.resolve([]),
    listPublicEvents().catch(() => ({ upcoming: [], past: [] })),
    listRecommendations(session.account).catch(() => []),
    listOwnOutcomeSurveys(session.account).catch(() => []),
    listMentoringRequests(session.account).catch(() => []),
    listAnnouncements("alumni").catch(() => []),
  ])
  const openSurvey = surveys.find((row) => row.open)
  return (
    <RoleShell
      title="Dashboard"
      description={`Welcome back, ${session.account.fullName}. Your graduate workspace is ready.`}
      actions={<Button href="/alumni/profile" variant="secondary">View profile</Button>}
    >
      <div className="space-y-6">
        <AnnouncementsPanel
          userKey={session.account.id}
          items={announcements.map((item) => ({
            id: item.id,
            title: item.title,
            body: item.body,
            createdAt: item.createdAt.toISOString(),
            href: item.linkUrl,
          }))}
        />
        <div className={`grid grid-cols-1 gap-4 ${alumniCounsellingEnabled ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
          <StatCard label="My Applications" value={applications.length} icon={<Inbox size={20} aria-hidden="true" />} />
          {alumniCounsellingEnabled ? (
            <StatCard label="My Bookings" value={bookings.length} icon={<Calendar size={20} aria-hidden="true" />} />
          ) : null}
          <StatCard label="Open roles" value="Jobs" href="/opportunities" icon={<Briefcase size={20} aria-hidden="true" />} />
        </div>
        {openSurvey ? (
          <SectionCard title="Outcome survey" href="/outcomes">
            <p>An outcome survey is open. Tell the centre where you are after graduation.</p>
          </SectionCard>
        ) : (
          <SectionCard title="Outcome survey" href="/outcomes">
            <p className="type-help">No outcome survey is open right now.</p>
            <Button href="/outcomes" variant="secondary" className="mt-3">
              View outcome windows
            </Button>
          </SectionCard>
        )}
        <SectionCard title="Recommendations" href="/recommendations">
          {recommendations.length === 0 ? (
            <>
              <p className="type-help">No recommendations yet. Complete your profile to get matches.</p>
              <Button href="/alumni/profile" variant="secondary" className="mt-3">
                Complete profile
              </Button>
            </>
          ) : (
            <ul className="space-y-2">
              {recommendations.slice(0, 4).map((row) => (
                <li key={row.opportunityId}>{row.title}</li>
              ))}
            </ul>
          )}
        </SectionCard>
        <SectionCard title="Upcoming events" href="/events">
          {events.upcoming.length === 0 ? (
            <>
              <p className="type-help">No upcoming events. Check back later.</p>
              <Button href="/events" variant="secondary" className="mt-3">
                Browse events
              </Button>
            </>
          ) : (
            <div className="grid gap-3">
              {events.upcoming.slice(0, 3).map((event) => (
                <EventCard key={event.id} id={event.id} title={event.title} startsAt={event.startsAt} location={event.location} />
              ))}
            </div>
          )}
        </SectionCard>
        <SectionCard title="Mentoring requests" href="/directory">
          {mentoring.length === 0 ? (
            <>
              <p className="type-help">No mentoring requests. Open Alumni Connect to offer or review mentoring.</p>
              <Button href="/directory" variant="secondary" className="mt-3">
                Open directory
              </Button>
            </>
          ) : (
            <p>{mentoring.length} mentoring request{mentoring.length === 1 ? "" : "s"}.</p>
          )}
        </SectionCard>
      </div>
    </RoleShell>
  )
}
