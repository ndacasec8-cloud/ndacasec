import { getLivePages } from "@/server/config/school"
import { getPortalSession } from "@/server/auth/session"
import { listOwnApplications } from "@/server/services/applications"
import { listPublicOpportunities } from "@/server/services/opportunities"
import { LISTING_TYPES } from "@/ui/listing-types"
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
  const session = await getPortalSession()
  const [result, applications] = await Promise.all([
    listPublicOpportunities({
      query: filters.query,
      category: filters.type || filters.category,
      type: filters.type,
      location: filters.location,
      sort: filters.sort === "newest" ? "newest" : "deadline",
      page: pageParam(params),
    }),
    session && (session.account.role === "student" || session.account.role === "alumni")
      ? listOwnApplications(session.account).catch(() => [])
      : Promise.resolve([]),
  ])
  const applied = new Set(applications.map((row) => row.opportunityId))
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
            options: LISTING_TYPES.map((item) => ({ value: item.value, label: item.label })),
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
              id={row.id}
              href={`/opportunities/${row.id}`}
              title={row.title}
              organisation={row.organisationName ?? "Centre listing"}
              location={row.location}
              deadline={formatDate(row.deadline)}
              type={row.listingType}
              description={row.description}
              eligibility={row.eligibility as Record<string, unknown>}
              imageReady={row.imageStatus === "ready"}
              signedIn={Boolean(session)}
              applied={applied.has(row.id)}
              externalApplyUrl={row.externalApplyUrl}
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
