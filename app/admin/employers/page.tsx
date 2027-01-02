import { Building2 } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import { listEmployerIndustries, searchEmployers } from "@/server/services/employers"
import { Button } from "@/ui/button"
import { EmptyState } from "@/ui/empty-state"
import { Field, Input, Select } from "@/ui/field"
import { FilterBar } from "@/ui/filter-bar"
import { formatDate } from "@/ui/format"
import { statusLabel } from "@/ui/labels"
import { Pagination } from "@/ui/pagination"
import { PersonCell } from "@/ui/person-cell"
import { buildHref, pageParam, pageSizeParam, textParam, type SearchParams } from "@/ui/query"
import { EmployerAdminNav } from "@/ui/admin-section-nav"
import { RecordsTable } from "@/ui/records-table"
import { RoleShell } from "@/ui/role-shell"
import { SearchField } from "@/ui/search-field"
import { StatusBadge } from "@/ui/status-badge"

const PATH = "/admin/employers"
const WIDE = "hidden md:table-cell"
const STATUSES = ["pending_review", "approved", "rejected", "suspended", "deactivated", "incomplete"]

export default async function AdminEmployersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requirePagePermission("employers.manage")
  const params = await searchParams
  const pageSize = pageSizeParam(params)
  const filters = {
    query: textParam(params, "query"),
    status: textParam(params, "status"),
    industry: textParam(params, "industry"),
    from: textParam(params, "from"),
    to: textParam(params, "to"),
  }
  const [industries, result] = await Promise.all([
    listEmployerIndustries(),
    searchEmployers({ ...filters, page: pageParam(params), pageSize }),
  ])
  const filtered = Object.values(filters).some(Boolean)
  const queryParams = { ...filters, pageSize }

  return (
    <RoleShell
      title="Employers"
      description="Organisations that want to recruit. Those waiting for review come first. Open one to check its details and documents before you decide."
      actions={
        <>
          <Button href="/admin/employers?status=pending_review">Review queue</Button>
          <Button href="/admin/employers" variant="secondary">All employers</Button>
        </>
      }
    >
      <EmployerAdminNav current={filters.status === "pending_review" ? "/admin/employers?status=pending_review" : "/admin/employers"} />
      <FilterBar path={PATH} filtered={filtered}>
        <SearchField label="Find an employer" placeholder="Name, email or CAC number" defaultValue={filters.query} />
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
        <input type="hidden" name="pageSize" value={String(pageSize)} />
      </FilterBar>
      {result.rows.length === 0 ? (
        <EmptyState
          icon={<Building2 size={28} aria-hidden="true" />}
          title="No employers found"
          action={filtered ? <Button href={PATH} variant="secondary">Reset filters</Button> : undefined}
        >
          {filtered ? "Change or clear the filters to see more." : "Employers appear here after they sign up."}
        </EmptyState>
      ) : (
        <RecordsTable
          exportFilename="employers-selected.csv"
          exportHeaders={["Name", "Email", "Industry", "Status", "Registered"]}
          headers={["Employer", { label: "Industry", className: WIDE }, "Status", { label: "Registered", className: WIDE }]}
          rows={result.rows.map((row) => ({
            id: row.id,
            exportValues: [row.name, row.officialEmail, row.industry || "Not provided", row.status, formatDate(row.createdAt)],
            cells: [
              <PersonCell
                key="employer"
                href={`${PATH}/${row.id}`}
                name={row.name}
                detail={row.officialEmail}
                badge={row.status === "pending_review" ? { status: row.status } : undefined}
              />,
              <span key="industry" className={WIDE}>{row.industry || "Not provided"}</span>,
              <StatusBadge key="status" status={row.status} />,
              <span key="registered" className={`whitespace-nowrap ${WIDE}`}>{formatDate(row.createdAt)}</span>,
            ],
            actions: [
              { label: "View profile", href: `${PATH}/${row.id}` },
              { label: "Edit record", href: `${PATH}/${row.id}` },
              { label: "Contact", href: `mailto:${row.officialEmail}` },
            ],
          }))}
        />
      )}
      <Pagination
        page={result.page}
        pageSize={result.pageSize}
        total={result.total}
        noun={{ one: "employer", many: "employers" }}
        hrefFor={(page) => buildHref(PATH, { ...queryParams, page })}
        path={PATH}
        params={queryParams}
      />
    </RoleShell>
  )
}
