import { notFound } from "next/navigation"
import { getPortalSession } from "@/server/auth/session"
import { getPublicOpportunity } from "@/server/services/opportunities"
import { ApplyForm } from "@/ui/apply-form"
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
  return (
    <PublicShell>
      <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">
        {detail.listing.title}
      </h1>
      <p className="mt-2">
        {detail.organisation?.name ?? "Centre listing"} · {detail.listing.location}
      </p>
      <p className="mt-4">{detail.listing.description}</p>
      <dl className="mt-6 space-y-2">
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
          <dd>{detail.listing.deadline.toISOString()}</dd>
        </div>
        <div>
          <dt className="font-semibold">How to apply</dt>
          <dd>{detail.listing.applicationInstructions}</dd>
        </div>
      </dl>
      {canApply ? <SaveJobButton opportunityId={detail.listing.id} /> : null}
      {canApply ? <ApplyForm opportunityId={detail.listing.id} /> : null}
    </PublicShell>
  )
}
