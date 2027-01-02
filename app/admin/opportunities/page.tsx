import { Briefcase } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import { listActiveOpportunityCategories, searchAdminOpportunities } from "@/server/services/opportunities"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { Button } from "@/ui/button"
import { EmptyState } from "@/ui/empty-state"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { formatDate } from "@/ui/format"
import { listingStatusLabel } from "@/ui/labels"
import { Pagination } from "@/ui/pagination"
import { PersonCell } from "@/ui/person-cell"
import { buildHref, pageParam, pageSizeParam, textParam, type SearchParams } from "@/ui/query"
import { RecordsTable } from "@/ui/records-table"
import { RoleShell } from "@/ui/role-shell"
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
    employer: textParam(params, "employer"),
    location: textParam(params, "location"),
    deadlineFrom: textParam(params, "deadlineFrom"),
    deadlineTo: textParam(params, "deadlineTo"),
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
      <FilterToolbar
        path={PATH}
        searchPlaceholder="Search opportunities..."
        values={filters}
        preserve={{ pageSize }}
        resultCount={result.total}
        resultLabel="records"
        fields={[
          {
            key: "status",
            label: "Status",
            type: "select",
            emptyLabel: "All",
            options: STATUSES.map((status) => ({ value: status, label: listingStatusLabel(status) })),
          },
          {
            key: "category",
            label: "Type",
            type: "select",
            emptyLabel: "All",
            options: categories.map((category) => ({ value: category.slug, label: category.name })),
          },
          { key: "employer", label: "Employer", type: "text", emptyLabel: "Any", placeholder: "Organisation name" },
          { key: "location", label: "Location", type: "text", emptyLabel: "Any", placeholder: "City or remote" },
          { key: "deadlineFrom", label: "Deadline from", type: "date", emptyLabel: "Any" },
          { key: "deadlineTo", label: "Deadline to", type: "date", emptyLabel: "Any" },
        ]}
      />
      {result.rows.length === 0 ? (
        <EmptyState
          icon={<Briefcase size={28} aria-hidden="true" />}
          title="No opportunities found"
          action={
            filtered ? undefined : <Button href="/admin/opportunities/new">Publish a centre opportunity</Button>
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
