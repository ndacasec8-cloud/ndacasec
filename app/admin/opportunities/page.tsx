import { Briefcase } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import { listActiveOpportunityCategories, searchAdminOpportunities } from "@/server/services/opportunities"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { Button } from "@/ui/button"
import { EmptyState } from "@/ui/empty-state"
import { Field, Select } from "@/ui/field"
import { FilterBar } from "@/ui/filter-bar"
import { formatDate } from "@/ui/format"
import { listingStatusLabel } from "@/ui/labels"
import { Pagination } from "@/ui/pagination"
import { PersonCell } from "@/ui/person-cell"
import { buildHref, pageParam, pageSizeParam, textParam, type SearchParams } from "@/ui/query"
import { RecordsTable } from "@/ui/records-table"
import { RoleShell } from "@/ui/role-shell"
import { SearchField } from "@/ui/search-field"
import { StatusBadge } from "@/ui/status-badge"

const PATH = "/admin/opportunities"
const WIDE = "hidden md:table-cell"
const STATUSES = ["pending_review", "approved", "paused", "closed", "rejected", "expired", "withdrawn", "draft"]

export default async function AdminOpportunitiesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requirePagePermission("opportunities.manage")
  const params = await searchParams
  const pageSize = pageSizeParam(params)
  const filters = {
    query: textParam(params, "query"),
    status: textParam(params, "status"),
    category: textParam(params, "category"),
  }
  const [school, categories, result] = await Promise.all([
    getLiveSchoolConfig(),
    listActiveOpportunityCategories(),
    searchAdminOpportunities({ ...filters, page: pageParam(params), pageSize }),
  ])
  const filtered = Object.values(filters).some(Boolean)
  const queryParams = { ...filters, pageSize }

  return (
    <RoleShell
      title="Opportunities"
      description="Jobs, internships and other openings. Those waiting for review come first. Open one to read it before you approve it, or to take it off the site."
      actions={
        <>
          <Button href="/admin/opportunities/new">Publish a centre opportunity</Button>
          <Button href="/admin/opportunities?status=pending_review" variant="secondary">Review queue</Button>
        </>
      }
    >
      <FilterBar path={PATH} filtered={filtered}>
        <SearchField label="Find an opportunity" placeholder="Title or employer" defaultValue={filters.query} />
        <Field id="status" label="Status">
          <Select id="status" name="status" defaultValue={filters.status ?? ""}>
            <option value="">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>{listingStatusLabel(status)}</option>
            ))}
          </Select>
        </Field>
        <Field id="category" label="Type">
          <Select id="category" name="category" defaultValue={filters.category ?? ""}>
            <option value="">All types</option>
            {categories.map((category) => (
              <option key={category.slug} value={category.slug}>{category.name}</option>
            ))}
          </Select>
        </Field>
        <input type="hidden" name="pageSize" value={String(pageSize)} />
      </FilterBar>
      {result.rows.length === 0 ? (
        <EmptyState
          icon={<Briefcase size={28} aria-hidden="true" />}
          title="No opportunities found"
          action={
            filtered ? (
              <Button href={PATH} variant="secondary">Reset filters</Button>
            ) : (
              <Button href="/admin/opportunities/new">Publish a centre opportunity</Button>
            )
          }
        >
          {filtered ? "Change or clear the filters to see more." : "Opportunities appear here when approved employers submit them."}
        </EmptyState>
      ) : (
        <RecordsTable
          exportFilename="opportunities-selected.csv"
          exportHeaders={["Title", "Organisation", "Status", "Deadline"]}
          headers={["Opportunity", "Status", { label: "Deadline", className: WIDE }]}
          rows={result.rows.map((row) => ({
            id: row.id,
            exportValues: [row.title, row.organisationName ?? school.shortName, row.status, formatDate(row.deadline)],
            cells: [
              <PersonCell
                key="opportunity"
                href={`${PATH}/${row.id}`}
                name={row.title}
                detail={row.organisationName ?? school.shortName}
                badge={row.status === "pending_review" ? { status: row.status, label: listingStatusLabel(row.status) } : undefined}
              />,
              <StatusBadge key="status" status={row.status} label={listingStatusLabel(row.status)} />,
              <span key="deadline" className={`whitespace-nowrap ${WIDE}`}>{formatDate(row.deadline)}</span>,
            ],
            actions: [
              { label: "View listing", href: `${PATH}/${row.id}` },
              { label: "Edit record", href: `${PATH}/${row.id}` },
            ],
          }))}
        />
      )}
      <Pagination
        page={result.page}
        pageSize={result.pageSize}
        total={result.total}
        noun={{ one: "opportunity", many: "opportunities" }}
        hrefFor={(page) => buildHref(PATH, { ...queryParams, page })}
        path={PATH}
        params={queryParams}
      />
    </RoleShell>
  )
}
