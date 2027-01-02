import Link from "next/link"
import { notFound } from "next/navigation"
import { requirePageRole } from "@/server/auth/page-guards"
import { listOpenSeasons, listSeasonOpportunities } from "@/server/services/seasons"
import { formatDateTime } from "@/ui/format"
import { BackLink } from "@/ui/page-intro"
import { RoleShell } from "@/ui/role-shell"
import { SectionCard } from "@/ui/section-card"

export default async function SeasonOpportunitiesPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePageRole(["student", "alumni"])
  const { id } = await params
  let seasonName = ""
  let listings: Awaited<ReturnType<typeof listSeasonOpportunities>>
  try {
    const open = await listOpenSeasons(session.account)
    const season = open.find((row) => row.id === id)
    if (!season) notFound()
    seasonName = season.name
    listings = await listSeasonOpportunities(id, session.account)
  } catch {
    notFound()
  }
  return (
    <RoleShell
      title={seasonName}
      description="Season details and how to apply."
    >
      <BackLink href="/seasons">All trainee seasons</BackLink>
      <SectionCard title="Opportunities">
        {listings.length === 0 ? (
          <p className="type-help">No published opportunities are attached to this season yet.</p>
        ) : (
          <ul className="divide-y divide-[var(--color-border)]">
            {listings.map((listing) => (
              <li key={listing.id} className="py-3">
                <Link href={`/opportunities/${listing.id}`} className="font-medium text-[var(--color-primary)] underline">
                  {listing.title}
                </Link>
                <p className="mt-1 type-help">Apply by {formatDateTime(listing.deadline)}</p>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </RoleShell>
  )
}
