import Link from "next/link"
import { notFound } from "next/navigation"
import { getPortalSession } from "@/server/auth/session"
import { getPublicOpportunity } from "@/server/services/opportunities"
import { listOpenSeasons } from "@/server/services/seasons"
import { ApplyForm } from "@/ui/apply-form"
import { listingTypeLabel } from "@/ui/listing-types"
import { formatDate } from "@/ui/format"
import { PublicShell } from "@/ui/public-shell"
import { SaveJobButton } from "@/ui/save-job-button"

export default async function OpportunityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  let detail: Awaited<ReturnType<typeof getPublicOpportunity>>
  try {
    detail = await getPublicOpportunity(id)
  } catch {
    notFound()
  }
  const session = await getPortalSession()
  const canApply =
    session?.account.status === "active" &&
    (session.account.role === "student" || session.account.role === "alumni")
  const season =
    canApply && detail.listing.seasonId && session
      ? (await listOpenSeasons(session.account).catch(() => [])).find((row) => row.id === detail.listing.seasonId)
      : null
  return (
    <PublicShell banner={{ title: detail.listing.title, crumb: "Career Opportunities" }}>
      {detail.listing.imageStatus === "ready" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/opportunity-images/${detail.listing.id}/1600`} alt="" className="mb-4 max-h-80 w-full rounded-[var(--radius)] object-cover" />
      ) : null}
      <p className="inline-flex rounded-full bg-[var(--color-muted)] px-2 py-1 text-xs font-semibold">
        {listingTypeLabel(detail.listing.listingType)}
      </p>
      <p className="text-lg text-[var(--color-muted-foreground)]">
        {detail.organisation?.name ?? "Centre listing"} · {detail.listing.location}
      </p>
      {season ? (
        <p className="mt-2 text-sm">
          Part of{" "}
          <Link href={`/seasons/${season.id}`} className="font-medium text-[var(--color-primary)] underline">
            {season.name}
          </Link>
        </p>
      ) : null}
      <p className="mt-4">{detail.listing.description}</p>
      <dl className="mt-6 space-y-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 shadow-sm">
        <div>
          <dt className="font-semibold">Requirements</dt>
          <dd>{detail.listing.requirements}</dd>
        </div>
        <div>
          <dt className="font-semibold">Qualifications</dt>
          <dd>{detail.listing.qualifications}</dd>
        </div>
        <div>
          <dt className="font-semibold">Deadline</dt>
          <dd>{formatDate(detail.listing.deadline)}</dd>
        </div>
        <div>
          <dt className="font-semibold">How to apply</dt>
          <dd>{detail.listing.applicationInstructions}</dd>
        </div>
      </dl>
      {!session ? (
        <p className="mt-6">
          <a
            href={`/login?next=${encodeURIComponent(`/opportunities/${detail.listing.id}`)}`}
            className="ui-button ui-button-primary"
          >
            Apply
          </a>
        </p>
      ) : null}
      {canApply ? (
        <p className="mt-6">
          <a href="#apply" className="ui-button ui-button-primary">Apply</a>
        </p>
      ) : null}
      {canApply ? <SaveJobButton opportunityId={detail.listing.id} /> : null}
      {canApply ? (
        <div id="apply">
          <ApplyForm opportunityId={detail.listing.id} />
        </div>
      ) : null}
    </PublicShell>
  )
}
