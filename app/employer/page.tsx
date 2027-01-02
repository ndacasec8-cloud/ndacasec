import { Briefcase, CheckCircle, Inbox } from "lucide-react"
import { requirePageRole } from "@/server/auth/page-guards"
import { getEmployerOnboarding } from "@/server/services/employers"
import { listOwnOpportunities } from "@/server/services/opportunities"
import { Alert } from "@/ui/alert"
import { RoleShell } from "@/ui/role-shell"
import { SectionCard } from "@/ui/section-card"
import { StatCard } from "@/ui/stat-card"
import { StatusBadge } from "@/ui/status-badge"

export default async function EmployerHomePage() {
  const session = await requirePageRole(["employer"])
  const listings = await listOwnOpportunities(session.account)
  const onboarding = await getEmployerOnboarding(session.account)
  const active = listings.filter((row) => row.status === "approved").length
  return (
    <RoleShell
      title="Overview"
      description="Organisation status, active listings, and what still needs centre review."
    >
      <div className="space-y-6">
        {onboarding.organisation.status !== "approved" ? (
          <Alert>
            {onboarding.organisation.status === "pending_review"
              ? "Pending approval. You cannot publish listings until the centre approves this organisation."
              : "Complete your organisation profile and CAC pack, then wait for centre approval."}
          </Alert>
        ) : null}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Posted Opportunities" value={listings.length} icon={<Briefcase size={20} aria-hidden="true" />} />
          <StatCard label="Active Listings" value={active} icon={<CheckCircle size={20} aria-hidden="true" />} />
          <StatCard label="Awaiting review" value={listings.filter((row) => row.status === "pending_review").length} icon={<Inbox size={20} aria-hidden="true" />} />
        </div>
        <SectionCard title="Recent opportunities" href="/employer/opportunities">
          {listings.length === 0 ? (
            <p className="type-help py-6 text-center">No opportunities posted yet.</p>
          ) : (
            <ul className="divide-y divide-[var(--color-border)]">
              {listings.slice(0, 5).map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-3 py-3">
                  <p className="text-sm font-medium text-[var(--color-heading)]">{row.title}</p>
                  <StatusBadge status={row.status} />
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </RoleShell>
  )
}
