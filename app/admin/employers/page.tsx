import { Building2 } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import { listEmployerIndustries, searchEmployers } from "@/server/services/employers"
import { EmptyState } from "@/ui/empty-state"
import { Field, Input, Select } from "@/ui/field"
import { FilterBar } from "@/ui/filter-bar"
import { formatDate } from "@/ui/format"
import { statusLabel } from "@/ui/labels"
import { LinkedCell } from "@/ui/linked-cell"
import { PageIntro } from "@/ui/page-intro"
import { Pagination } from "@/ui/pagination"
import { buildHref, pageParam, textParam, type SearchParams } from "@/ui/query"
import { EmployerAdminNav } from "@/ui/admin-section-nav"
import { RoleShell } from "@/ui/role-shell"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

const PATH = "/admin/employers"
const WIDE = "hidden md:table-cell"
const STATUSES = ["pending_review", "approved", "rejected", "suspended", "deactivated", "incomplete"]

export default async function AdminEmployersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requirePagePermission("employers.manage")
  const params = await searchParams
  const filters = {
    query: textParam(params, "query"),
    status: textParam(params, "status"),
    industry: textParam(params, "industry"),
    from: textParam(params, "from"),
    to: textParam(params, "to"),
  }
  const [industries, result] = await Promise.all([
    listEmployerIndustries(),
    searchEmployers({ ...filters, page: pageParam(params), pageSize: 20 }),
  ])
  const filtered = Object.values(filters).some(Boolean)

  return (
    <RoleShell title="Employers">
      <EmployerAdminNav current={filters.status === "pending_review" ? "/admin/employers?status=pending_review" : "/admin/employers"} />
      <PageIntro>
        Organisations that want to recruit. Those waiting for review come first. Open one to check its details and documents before you decide.
      </PageIntro>
      <FilterBar path={PATH} filtered={filtered}>
        <Field id="query" label="Find an employer">
          <Input id="query" name="query" type="search" placeholder="Name, email or CAC number" defaultValue={filters.query} />
        </Field>
        <Field id="status" label="Status">
          <Select id="status" name="status" defaultValue={filters.status ?? ""}>
            <option value="">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>{statusLabel(status)}</option>
            ))}
          </Select>
        </Field>
        <Field id="industry" label="Industry">
          <Select id="industry" name="industry" defaultValue={filters.industry ?? ""}>
            <option value="">All industries</option>
            {industries.map((industry) => (
              <option key={industry} value={industry}>{industry}</option>
            ))}
          </Select>
        </Field>
        <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2 xl:col-span-4 xl:max-w-xl">
          <Field id="from" label="Registered from">
            <Input id="from" name="from" type="date" defaultValue={filters.from} />
          </Field>
          <Field id="to" label="Registered to">
            <Input id="to" name="to" type="date" defaultValue={filters.to} />
          </Field>
        </div>
      </FilterBar>
      {result.rows.length === 0 ? (
        <EmptyState icon={<Building2 size={28} aria-hidden="true" />} title="No employers found">
          {filtered ? "Change or clear the filters to see more." : "Employers appear here after they sign up."}
        </EmptyState>
      ) : (
        <Table headers={["Employer", { label: "Industry", className: WIDE }, "Status", { label: "Registered", className: WIDE }]}>
          {result.rows.map((row) => (
            <tr key={row.id} className="border-t border-gray-200">
              <LinkedCell href={`${PATH}/${row.id}`} title={row.name} detail={row.officialEmail} />
              <td className={`px-4 py-3 ${WIDE}`}>{row.industry || "Not provided"}</td>
              <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
              <td className={`whitespace-nowrap px-4 py-3 ${WIDE}`}>{formatDate(row.createdAt)}</td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination
        page={result.page}
        pageSize={result.pageSize}
        total={result.total}
        noun={{ one: "employer", many: "employers" }}
        hrefFor={(page) => buildHref(PATH, { ...filters, page })}
      />
    </RoleShell>
  )
}
