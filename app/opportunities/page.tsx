import { getLivePages } from "@/server/config/school"
import { listPublicOpportunities } from "@/server/services/opportunities"
import { JobCard } from "@/ui/job-card"
import { PublicShell } from "@/ui/public-shell"

export default async function OpportunitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ query?: string; category?: string; page?: string }>
}) {
  const params = await searchParams
  const pages = await getLivePages()
  const result = await listPublicOpportunities({
    query: params.query,
    category: params.category,
    page: Number(params.page ?? "1"),
  })
  return (
    <PublicShell banner={pages.banners.opportunities}>
      <form className="flex flex-wrap gap-3">
        <label className="sr-only" htmlFor="query">Search opportunities</label>
        <input
          id="query"
          name="query"
          defaultValue={params.query ?? ""}
          placeholder="Search"
          className="min-h-11 rounded-lg border border-[var(--color-border)] px-3"
        />
        <button className="min-h-11 rounded-lg bg-[var(--color-primary)] px-4 font-bold text-white">
          Search
        </button>
      </form>
      <div className="mt-6 space-y-4">
        {result.rows.length === 0 ? (
          <p className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-12 text-center text-[var(--color-muted-foreground)]">
            No active opportunities found at the moment.
          </p>
        ) : (
          result.rows.map((row) => (
            <JobCard
              key={row.id}
              href={`/opportunities/${row.id}`}
              title={row.title}
              organisation={row.organisationName ?? "Centre listing"}
              location={row.location}
              deadline={row.deadline.toISOString().slice(0, 10)}
            />
          ))
        )}
      </div>
      <p className="mt-4 type-help">
        Page {result.page} of {Math.max(1, Math.ceil(result.total / result.pageSize))}
      </p>
    </PublicShell>
  )
}
