import Link from "next/link"
import { listPublicOpportunities } from "@/server/services/opportunities"
import { PublicShell } from "@/ui/public-shell"

export default async function OpportunitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ query?: string; category?: string; page?: string }>
}) {
  const params = await searchParams
  const result = await listPublicOpportunities({
    query: params.query,
    category: params.category,
    page: Number(params.page ?? "1"),
  })
  return (
    <PublicShell>
      <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">
        Opportunities
      </h1>
      <form className="mt-6 flex flex-wrap gap-3">
        <input
          name="query"
          defaultValue={params.query ?? ""}
          placeholder="Search"
          className="min-h-11 rounded-[var(--radius)] border border-[var(--color-border)] px-3"
        />
        <button className="min-h-11 rounded-[var(--radius)] bg-[var(--color-primary)] px-4 text-[var(--color-on-primary)]">
          Search
        </button>
      </form>
      <ul className="mt-6 space-y-3">
        {result.rows.map((row) => (
          <li
            key={row.id}
            className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-4"
          >
            <Link href={`/opportunities/${row.id}`} className="text-xl font-semibold underline">
              {row.title}
            </Link>
            <p>
              {row.organisationName ?? "Centre listing"} · {row.location} · {row.categorySlug}
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-4">
        Page {result.page} of {Math.max(1, Math.ceil(result.total / result.pageSize))}
      </p>
    </PublicShell>
  )
}
