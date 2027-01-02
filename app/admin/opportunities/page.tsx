import { Briefcase } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import { listActiveOpportunityCategories, searchAdminOpportunities } from "@/server/services/opportunities"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { Button } from "@/ui/button"
import { EmptyState } from "@/ui/empty-state"
import { Field, Input, Select } from "@/ui/field"
import { FilterBar } from "@/ui/filter-bar"
import { formatDate } from "@/ui/format"
import { listingStatusLabel } from "@/ui/labels"
import { LinkedCell } from "@/ui/linked-cell"
import { PageIntro } from "@/ui/page-intro"
import { Pagination } from "@/ui/pagination"
import { buildHref, pageParam, textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

const PATH = "/admin/opportunities"
const WIDE = "hidden md:table-cell"
const STATUSES = ["pending_review", "approved", "paused", "closed", "rejected", "expired", "withdrawn", "draft"]

export default async function AdminOpportunitiesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requirePagePermission("opportunities.manage")
  const params = await searchParams
  const filters = {
    query: textParam(params, "query"),
    status: textParam(params, "status"),
    category: textParam(params, "category"),
  }
  const [school, categories, result] = await Promise.all([
    getLiveSchoolConfig(),
    listActiveOpportunityCategories(),
    searchAdminOpportunities({ ...filters, page: pageParam(params), pageSize: 20 }),
  ])
  const filtered = Object.values(filters).some(Boolean)

  return (
    <RoleShell title="Opportunities">
      <PageIntro
        action={
          <Button href="/admin/opportunities/new" className="text-sm">
            Publish a centre opportunity
          </Button>
        }
      >
        Jobs, internships and other openings. Those waiting for review come first. Open one to read it before you approve it, or to take it off the site.
      </PageIntro>
      <FilterBar path={PATH} filtered={filtered}>
        <Field id="query" label="Find an opportunity">
          <Input id="query" name="query" type="search" placeholder="Title or employer" defaultValue={filters.query} />
        </Field>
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
      </FilterBar>
      {result.rows.length === 0 ? (
        <EmptyState icon={<Briefcase size={28} aria-hidden="true" />} title="No opportunities found">
          {filtered ? "Change or clear the filters to see more." : "Opportunities appear here when approved employers submit them."}
        </EmptyState>
      ) : (
        <Table headers={["Opportunity", "Status", { label: "Deadline", className: WIDE }]}>
          {result.rows.map((row) => (
            <tr key={row.id} className="border-t border-gray-200">
              <LinkedCell href={`${PATH}/${row.id}`} title={row.title} detail={row.organisationName ?? school.shortName} />
              <td className="px-4 py-3"><StatusBadge status={row.status} label={listingStatusLabel(row.status)} /></td>
              <td className={`whitespace-nowrap px-4 py-3 ${WIDE}`}>{formatDate(row.deadline)}</td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination
        page={result.page}
        pageSize={result.pageSize}
        total={result.total}
        noun={{ one: "opportunity", many: "opportunities" }}
        hrefFor={(page) => buildHref(PATH, { ...filters, page })}
      />
    </RoleShell>
  )
}
