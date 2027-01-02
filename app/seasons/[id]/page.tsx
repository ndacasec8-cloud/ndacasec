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
    <RoleShell title={seasonName}>
      <BackLink href="/seasons">All trainee seasons</BackLink>
      <SectionCard title="Opportunities">
        {listings.length === 0 ? (
          <p className="text-sm text-gray-700">No published opportunities are attached to this season yet.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {listings.map((listing) => (
              <li key={listing.id} className="py-3">
                <Link href={`/opportunities/${listing.id}`} className="font-medium text-[var(--color-primary)] underline">
                  {listing.title}
                </Link>
                <p className="mt-1 text-sm text-gray-700">Apply by {formatDateTime(listing.deadline)}</p>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>
    </RoleShell>
  )
}
