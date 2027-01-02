import Link from "next/link"
import { notFound } from "next/navigation"
import { requirePagePermission } from "@/server/auth/page-guards"
import { getAdminSeason } from "@/server/services/seasons"
import { FactList } from "@/ui/fact-list"
import { formatDate, formatDateTime } from "@/ui/format"
import { listingStatusLabel } from "@/ui/labels"
import { BackLink } from "@/ui/page-intro"
import { RoleShell } from "@/ui/role-shell"
import { SeasonAttachForm } from "@/ui/season-attach-form"
import { SectionCard } from "@/ui/section-card"
import { StatusBadge } from "@/ui/status-badge"

export default async function AdminSeasonPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePagePermission("opportunities.manage")
  const { id } = await params
  let detail: Awaited<ReturnType<typeof getAdminSeason>>
  try {
    detail = await getAdminSeason(session.account, id)
  } catch {
    notFound()
  }
  const eligibility = detail.season.eligibility as Record<string, unknown>

  return (
    <RoleShell
      title={detail.season.name}
      description="Employers and opportunities attached to this graduate-trainee season."
    >
      <BackLink href="/admin/seasons">All trainee seasons</BackLink>
      <div className="space-y-6">
        <SectionCard title="Season">
          <div className="mb-4">
            <StatusBadge status={detail.season.status} />
          </div>
          <FactList
            facts={[
              { label: "Opens", value: formatDateTime(detail.season.startsAt) },
              { label: "Closes", value: formatDateTime(detail.season.endsAt) },
              { label: "Faculties", value: Array.isArray(eligibility.faculties) ? eligibility.faculties.join(", ") : "Any" },
              { label: "Departments", value: Array.isArray(eligibility.departments) ? eligibility.departments.join(", ") : "Any" },
              { label: "Levels", value: Array.isArray(eligibility.levels) ? eligibility.levels.join(", ") : "Any" },
              { label: "Minimum CGPA", value: eligibility.minCgpa == null ? "Any" : String(eligibility.minCgpa) },
              { label: "Graduation year", value: eligibility.graduationYear == null ? "Any" : String(eligibility.graduationYear) },
              { label: "Who can apply", value: Array.isArray(eligibility.roles) ? eligibility.roles.join(", ") : "Students and graduates" },
            ]}
          />
        </SectionCard>
        <SectionCard title="Participating employers">
          {detail.employers.length === 0 ? (
            <p className="type-help">No employer was named for this season.</p>
          ) : (
            <ul className="list-disc pl-5 text-sm text-[var(--color-foreground)]">
              {detail.employers.map((employer) => (
                <li key={employer.id}>{employer.name}</li>
              ))}
            </ul>
          )}
        </SectionCard>
        <SectionCard title="Opportunities">
          {detail.listings.length === 0 ? (
            <p className="mb-4 type-help">No opportunity is attached yet.</p>
          ) : (
            <ul className="mb-4 divide-y divide-gray-100">
              {detail.listings.map((listing) => (
                <li key={listing.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <Link href={`/admin/opportunities/${listing.id}`} className="font-medium text-[var(--color-primary)] underline">
                    {listing.title}
                  </Link>
                  <span className="text-gray-600">{listingStatusLabel(listing.status)} · {formatDate(listing.deadline)}</span>
                </li>
              ))}
            </ul>
          )}
          {detail.season.status !== "closed" ? <SeasonAttachForm seasonId={detail.season.id} /> : null}
        </SectionCard>
        <SectionCard title="Season figures">
          <FactList
            facts={[
              { label: "Opportunities", value: String(detail.report.opportunities) },
              { label: "Applications", value: String(detail.report.applications) },
              { label: "Selected", value: String(detail.report.selected) },
            ]}
          />
        </SectionCard>
      </div>
    </RoleShell>
  )
}
