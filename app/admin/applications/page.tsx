import { ClipboardList } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import { listAdminApplications } from "@/server/services/recruitment"
import { getSetting } from "@/server/services/settings"
import { Button } from "@/ui/button"
import { EmptyState } from "@/ui/empty-state"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { formatDate } from "@/ui/format"
import { applicationStatusLabel } from "@/ui/labels"
import { Pagination } from "@/ui/pagination"
import { PersonCell } from "@/ui/person-cell"
import { buildHref, pageParam, pageSizeParam, textParam, type SearchParams } from "@/ui/query"
import { RecordsTable } from "@/ui/records-table"
import { RoleShell } from "@/ui/role-shell"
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
    opportunity: textParam(params, "opportunity") ?? textParam(params, "opportunityId"),
    employer: textParam(params, "employer"),
    from: textParam(params, "from"),
    to: textParam(params, "to"),
  }
  const [inbox, statusLabels] = await Promise.all([
    listAdminApplications({
      query: filters.query,
      status: filters.status,
      opportunity: filters.opportunity,
      employer: filters.employer,
      from: filters.from,
      to: filters.to,
      page: pageParam(params),
      pageSize,
    }),
    getSetting("applicationStatusLabels"),
  ])
  const labels =
    statusLabels && typeof statusLabels === "object" && !Array.isArray(statusLabels)
      ? (statusLabels as Record<string, string>)
      : {}
  const filtered = Object.values(filters).some(Boolean)
  const queryParams = { ...filters, pageSize }
  const statusOptions = STATUSES.map((status) => ({
    value: status,
    label: applicationStatusLabel(status, labels),
  }))

  return (
    <RoleShell
      title="Applications"
      description="Every application sent to an employer or to the centre. Open one to read the answers, download the files, and record a centre note."
      actions={<Button href="/admin/opportunities" variant="secondary">Opportunities</Button>}
    >
      <FilterToolbar
        path={PATH}
        searchPlaceholder="Search applications..."
        values={filters}
        preserve={{ pageSize }}
        resultCount={inbox.total}
        resultLabel="records"
        fields={[
          { key: "status", label: "Status", type: "select", emptyLabel: "All", options: statusOptions },
          { key: "opportunity", label: "Opportunity", type: "text", emptyLabel: "Any", placeholder: "Listing title" },
          { key: "employer", label: "Employer", type: "text", emptyLabel: "Any", placeholder: "Organisation name" },
          { key: "from", label: "Submitted from", type: "date", emptyLabel: "Any" },
          { key: "to", label: "Submitted to", type: "date", emptyLabel: "Any" },
        ]}
      />
      {inbox.rows.length === 0 ? (
        <EmptyState
          icon={<ClipboardList size={28} aria-hidden="true" />}
          title="No applications found"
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
