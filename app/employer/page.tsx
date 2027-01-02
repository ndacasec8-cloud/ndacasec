import { Briefcase, CheckCircle, Inbox } from "lucide-react"
import { requirePageRole } from "@/server/auth/page-guards"
import { listAnnouncements } from "@/server/services/content"
import { getEmployerOnboarding } from "@/server/services/employers"
import { listOwnOpportunities } from "@/server/services/opportunities"
import { listEmployerApplications } from "@/server/services/recruitment"
import { listOpenSeasons } from "@/server/services/seasons"
import { Alert } from "@/ui/alert"
import { AnnouncementsPanel } from "@/ui/announcements-panel"
import { Button } from "@/ui/button"
import { RoleShell } from "@/ui/role-shell"
import { SectionCard } from "@/ui/section-card"
import { StatCard } from "@/ui/stat-card"
import { StatusBadge } from "@/ui/status-badge"

const isWithinLastWeek = (value: Date) => {
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - 7)
  return value.getTime() >= cutoff.getTime()
}

export default async function EmployerHomePage() {
  const session = await requirePageRole(["employer"])
  const listings = await listOwnOpportunities(session.account)
  const onboarding = await getEmployerOnboarding(session.account)
  const applications = await listEmployerApplications({ actor: session.account }).catch(() => ({ rows: [], listings: [] }))
  const seasons = await listOpenSeasons(session.account).catch(() => [])
  const announcements = await listAnnouncements("employer").catch(() => [])
  const recent = applications.rows.filter((row) => isWithinLastWeek(row.submittedAt))
  const awaiting = listings.filter((row) => row.status === "pending_review")
  return (
    <RoleShell title="Overview" description="Organisation status, active listings, and what still needs centre review.">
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
        {onboarding.organisation.status !== "approved" ? (
          <Alert>
            {onboarding.organisation.status === "pending_review"
              ? "Pending approval. You cannot publish listings until the centre approves this organisation."
              : "Complete your organisation profile and CAC pack, then wait for centre approval."}
          </Alert>
        ) : null}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="New applications (7 days)" value={recent.length} href="/employer/applications" icon={<Inbox size={20} aria-hidden="true" />} />
          <StatCard label="Active Listings" value={listings.filter((row) => row.status === "approved").length} icon={<CheckCircle size={20} aria-hidden="true" />} />
          <StatCard label="Awaiting review" value={awaiting.length} icon={<Briefcase size={20} aria-hidden="true" />} />
        </div>
        <SectionCard title="Applications received" href="/employer/applications">
          {applications.rows.length === 0 ? (
            <>
              <p className="type-help">No applications yet. Publish a listing to start receiving applicants.</p>
              <Button href="/employer/opportunities" variant="secondary" className="mt-3">
                Manage listings
              </Button>
            </>
          ) : (
            <p>{recent.length} new in the last 7 days.</p>
          )}
        </SectionCard>
        <SectionCard title="Listings awaiting review" href="/employer/opportunities">
          {awaiting.length === 0 ? (
            <>
              <p className="type-help">No listings are waiting for review.</p>
              <Button href="/employer/opportunities" variant="secondary" className="mt-3">
                Create a listing
              </Button>
            </>
          ) : (
            <ul className="divide-y divide-[var(--color-border)]">
              {awaiting.map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-3 py-3">
                  <p className="text-sm font-medium">{row.title}</p>
                  <StatusBadge status={row.status} />
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
        <SectionCard title="Trainee seasons" href="/seasons">
          {seasons.length === 0 ? (
            <>
              <p className="type-help">No open trainee seasons.</p>
              <Button href="/seasons" variant="secondary" className="mt-3">
                View seasons
              </Button>
            </>
          ) : (
            <p>{seasons.length} open season{seasons.length === 1 ? "" : "s"}.</p>
          )}
        </SectionCard>
      </div>
    </RoleShell>
  )
}
