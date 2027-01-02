import { ClipboardList } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import { listAdminApplications } from "@/server/services/recruitment"
import { getSetting } from "@/server/services/settings"
import { EmptyState } from "@/ui/empty-state"
import { Field, Input, Select } from "@/ui/field"
import { FilterBar } from "@/ui/filter-bar"
import { formatDate } from "@/ui/format"
import { applicationStatusLabel } from "@/ui/labels"
import { LinkedCell } from "@/ui/linked-cell"
import { PageIntro } from "@/ui/page-intro"
import { Pagination } from "@/ui/pagination"
import { buildHref, pageParam, textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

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
  const filters = {
    query: textParam(params, "query"),
    status: textParam(params, "status"),
    opportunityId: textParam(params, "opportunityId"),
  }
  const [inbox, statusLabels] = await Promise.all([
    listAdminApplications({ ...filters, page: pageParam(params), pageSize: 20 }),
    getSetting("applicationStatusLabels"),
  ])
  const labels =
    statusLabels && typeof statusLabels === "object" && !Array.isArray(statusLabels)
      ? (statusLabels as Record<string, string>)
      : {}
  const filtered = Object.values(filters).some(Boolean)

  return (
    <RoleShell title="Applications">
      <PageIntro>
        Every application sent to an employer or to the centre. Open one to read the answers, download the files, and record a centre note.
      </PageIntro>
      <FilterBar path={PATH} filtered={filtered}>
        <Field id="query" label="Find an application">
          <Input id="query" name="query" type="search" placeholder="Name, email or opportunity" defaultValue={filters.query} />
        </Field>
        <Field id="status" label="Status">
          <Select id="status" name="status" defaultValue={filters.status ?? ""}>
            <option value="">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>{applicationStatusLabel(status, labels)}</option>
            ))}
          </Select>
        </Field>
        {filters.opportunityId ? <input type="hidden" name="opportunityId" value={filters.opportunityId} /> : null}
      </FilterBar>
      {inbox.rows.length === 0 ? (
        <EmptyState icon={<ClipboardList size={28} aria-hidden="true" />} title="No applications found">
          {filtered ? "Change or clear the filters to see more." : "Applications appear here when people apply."}
        </EmptyState>
      ) : (
        <Table headers={["Applicant", "Opportunity", "Status", { label: "Submitted", className: WIDE }]}>
          {inbox.rows.map((row) => (
            <tr key={row.id} className="border-t border-gray-200">
              <LinkedCell href={`${PATH}/${row.id}`} title={row.fullName} detail={row.email} />
              <td className="px-4 py-3">{row.title}</td>
              <td className="px-4 py-3">
                <StatusBadge status={row.status} label={applicationStatusLabel(row.status, labels)} />
              </td>
              <td className={`whitespace-nowrap px-4 py-3 ${WIDE}`}>{formatDate(row.submittedAt)}</td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination
        page={inbox.page}
        pageSize={inbox.pageSize}
        total={inbox.total}
        noun={{ one: "application", many: "applications" }}
        hrefFor={(page) => buildHref(PATH, { ...filters, page })}
      />
    </RoleShell>
  )
}
