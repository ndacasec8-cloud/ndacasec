import { ClipboardList } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import { listAdminApplications } from "@/server/services/recruitment"
import { getSetting } from "@/server/services/settings"
import { Button } from "@/ui/button"
import { EmptyState } from "@/ui/empty-state"
import { Field, Select } from "@/ui/field"
import { FilterBar } from "@/ui/filter-bar"
import { formatDate } from "@/ui/format"
import { applicationStatusLabel } from "@/ui/labels"
import { Pagination } from "@/ui/pagination"
import { PersonCell } from "@/ui/person-cell"
import { buildHref, pageParam, pageSizeParam, textParam, type SearchParams } from "@/ui/query"
import { RecordsTable } from "@/ui/records-table"
import { RoleShell } from "@/ui/role-shell"
import { SearchField } from "@/ui/search-field"
import { StatusBadge } from "@/ui/status-badge"

const PATH = "/admin/applications"
const WIDE = "hidden md:table-cell"
const STATUSES = [
  "submitted",
  "under_review",
  "shortlisted",
  "interview_scheduled",
  "selected",
  "rejected",
  "withdrawn",
] as const

export default async function AdminApplicationsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requirePagePermission("applications.oversee")
  const params = await searchParams
  const pageSize = pageSizeParam(params)
  const filters = {
    query: textParam(params, "query"),
    status: textParam(params, "status"),
    opportunityId: textParam(params, "opportunityId"),
  }
  const [inbox, statusLabels] = await Promise.all([
    listAdminApplications({ ...filters, page: pageParam(params), pageSize }),
    getSetting("applicationStatusLabels"),
  ])
  const labels =
    statusLabels && typeof statusLabels === "object" && !Array.isArray(statusLabels)
      ? (statusLabels as Record<string, string>)
      : {}
  const filtered = Object.values(filters).some(Boolean)
  const queryParams = { ...filters, pageSize }

  return (
    <RoleShell
      title="Applications"
      description="Every application sent to an employer or to the centre. Open one to read the answers, download the files, and record a centre note."
      actions={<Button href="/admin/opportunities" variant="secondary">Opportunities</Button>}
    >
      <FilterBar path={PATH} filtered={filtered}>
        <SearchField label="Find an application" placeholder="Name, email or opportunity" defaultValue={filters.query} />
        <Field id="status" label="Status">
          <Select id="status" name="status" defaultValue={filters.status ?? ""}>
            <option value="">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>{applicationStatusLabel(status, labels)}</option>
            ))}
          </Select>
        </Field>
        {filters.opportunityId ? <input type="hidden" name="opportunityId" value={filters.opportunityId} /> : null}
        <input type="hidden" name="pageSize" value={String(pageSize)} />
      </FilterBar>
      {inbox.rows.length === 0 ? (
        <EmptyState
          icon={<ClipboardList size={28} aria-hidden="true" />}
          title="No applications found"
          action={filtered ? <Button href={PATH} variant="secondary">Reset filters</Button> : undefined}
        >
          {filtered ? "Change or clear the filters to see more." : "Applications appear here when people apply."}
        </EmptyState>
      ) : (
        <RecordsTable
          exportFilename="applications-selected.csv"
          exportHeaders={["Applicant", "Email", "Opportunity", "Status", "Submitted"]}
          headers={["Applicant", "Opportunity", "Status", { label: "Submitted", className: WIDE }]}
          rows={inbox.rows.map((row) => ({
            id: row.id,
            exportValues: [row.fullName, row.email, row.title, row.status, formatDate(row.submittedAt)],
            cells: [
              <PersonCell key="applicant" href={`${PATH}/${row.id}`} name={row.fullName} detail={row.email} />,
              <span key="opportunity">{row.title}</span>,
              <StatusBadge key="status" status={row.status} label={applicationStatusLabel(row.status, labels)} />,
              <span key="submitted" className={`whitespace-nowrap ${WIDE}`}>{formatDate(row.submittedAt)}</span>,
            ],
            actions: [
              { label: "View application", href: `${PATH}/${row.id}` },
              { label: "Edit record", href: `${PATH}/${row.id}` },
            ],
          }))}
        />
      )}
      <Pagination
        page={inbox.page}
        pageSize={inbox.pageSize}
        total={inbox.total}
        noun={{ one: "application", many: "applications" }}
        hrefFor={(page) => buildHref(PATH, { ...queryParams, page })}
        path={PATH}
        params={queryParams}
      />
    </RoleShell>
  )
}
