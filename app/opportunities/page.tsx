import { getLivePages } from "@/server/config/school"
import { listActiveOpportunityCategories, listPublicOpportunities } from "@/server/services/opportunities"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { formatDate } from "@/ui/format"
import { JobCard } from "@/ui/job-card"
import { Pagination } from "@/ui/pagination"
import { PublicShell } from "@/ui/public-shell"
import { buildHref, pageParam, textParam, type SearchParams } from "@/ui/query"

export default async function OpportunitiesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const params = await searchParams
  const pages = await getLivePages()
  const filters = {
    query: textParam(params, "query"),
    category: textParam(params, "category"),
    type: textParam(params, "type"),
    location: textParam(params, "location"),
    sort: textParam(params, "sort"),
  }
  const [result, categories] = await Promise.all([
    listPublicOpportunities({
      query: filters.query,
      category: filters.category,
      type: filters.type,
      location: filters.location,
      sort: filters.sort === "newest" ? "newest" : "deadline",
      page: pageParam(params),
    }),
    listActiveOpportunityCategories().catch(() => []),
  ])
  return (
    <PublicShell banner={pages.banners.opportunities}>
      <FilterToolbar
        path="/opportunities"
        searchPlaceholder="Search opportunities"
        values={filters}
        resultCount={result.total}
        resultLabel="opportunities"
        fields={[
          {
            key: "type",
            label: "Type",
            type: "select",
            emptyLabel: "All types",
            options: categories.map((category) => ({ value: category.slug, label: category.name })),
          },
          {
            key: "category",
            label: "Category",
            type: "select",
            emptyLabel: "All categories",
            options: categories.map((category) => ({ value: category.slug, label: category.name })),
          },
          { key: "location", label: "Location", type: "text", emptyLabel: "Any", placeholder: "Location" },
          {
            key: "sort",
            label: "Sort",
            type: "select",
            emptyLabel: "Closing soon",
            options: [
              { value: "deadline", label: "Closing soon" },
              { value: "newest", label: "Newest" },
            ],
          },
        ]}
      />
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
              deadline={formatDate(row.deadline)}
              type={row.categorySlug}
              salaryText={row.salaryText}
            />
          ))
        )}
      </div>
      <Pagination
        page={result.page}
        pageSize={result.pageSize}
        total={result.total}
        noun={{ one: "opportunity", many: "opportunities" }}
        hrefFor={(page) => buildHref("/opportunities", { ...filters, page })}
      />
    </PublicShell>
  )
}
