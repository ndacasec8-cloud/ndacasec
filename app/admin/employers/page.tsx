import { Building2 } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import { listEmployerIndustries, searchEmployers } from "@/server/services/employers"
import { Button } from "@/ui/button"
import { EmptyState } from "@/ui/empty-state"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { formatDate } from "@/ui/format"
import { statusLabel } from "@/ui/labels"
import { Pagination } from "@/ui/pagination"
import { PersonCell } from "@/ui/person-cell"
import { buildHref, pageParam, pageSizeParam, textParam, type SearchParams } from "@/ui/query"
import { EmployerAdminNav } from "@/ui/admin-section-nav"
import { RecordsTable } from "@/ui/records-table"
import { RoleShell } from "@/ui/role-shell"
import { StatusBadge } from "@/ui/status-badge"

const PATH = "/admin/employers"
const WIDE = "hidden md:table-cell"
const STATUSES = ["pending_review", "approved", "rejected", "suspended", "deactivated", "incomplete"]
const VERIFICATIONS = ["pending_review", "approved", "rejected"]

export default async function AdminEmployersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requirePagePermission("employers.manage")
  const params = await searchParams
  const pageSize = pageSizeParam(params)
  const filters = {
    query: textParam(params, "query"),
    status: textParam(params, "status"),
    verification: textParam(params, "verification"),
    sector: textParam(params, "sector") ?? textParam(params, "industry"),
    from: textParam(params, "from"),
    to: textParam(params, "to"),
  }
  const [industries, result] = await Promise.all([
    listEmployerIndustries(),
    searchEmployers({
      query: filters.query,
      status: filters.status,
      verification: filters.verification,
      sector: filters.sector,
      from: filters.from,
      to: filters.to,
      page: pageParam(params),
      pageSize,
    }),
  ])
  const filtered = Object.values(filters).some(Boolean)
  const queryParams = { ...filters, pageSize }

  return (
    <RoleShell
      title="Employers"
      description="Organisations that want to recruit. Those waiting for review come first. Open one to check its details and documents before you decide."
      actions={
        <>
          <Button href="/admin/employers?verification=pending_review">Review queue</Button>
          <Button href="/admin/employers" variant="secondary">All employers</Button>
        </>
      }
    >
      <EmployerAdminNav current={filters.verification === "pending_review" || filters.status === "pending_review" ? "/admin/employers?status=pending_review" : "/admin/employers"} />
      <FilterToolbar
        path={PATH}
        searchPlaceholder="Search employers..."
        values={filters}
        preserve={{ pageSize }}
        resultCount={result.total}
        resultLabel="records"
        fields={[
          {
            key: "verification",
            label: "Verification",
            type: "select",
            emptyLabel: "Any",
            options: VERIFICATIONS.map((status) => ({ value: status, label: statusLabel(status) })),
          },
          {
            key: "status",
            label: "Status",
            type: "select",
            emptyLabel: "All",
            options: STATUSES.map((status) => ({ value: status, label: statusLabel(status) })),
          },
          {
            key: "sector",
            label: "Sector",
            type: "select",
            emptyLabel: "All",
            options: industries.map((industry) => ({ value: industry, label: industry })),
          },
          { key: "from", label: "Registered from", type: "date", emptyLabel: "Any" },
          { key: "to", label: "Registered to", type: "date", emptyLabel: "Any" },
        ]}
      />
      {result.rows.length === 0 ? (
        <EmptyState
          icon={<Building2 size={28} aria-hidden="true" />}
          title="No employers found"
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
