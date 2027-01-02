import { UserPlus, Users } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import { ACCOUNT_STATUSES, ROLES } from "@/server/auth/roles"
import { searchAccounts } from "@/server/services/account-admin"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { Button } from "@/ui/button"
import { EmptyState } from "@/ui/empty-state"
import { Field, Select } from "@/ui/field"
import { FilterBar } from "@/ui/filter-bar"
import { formatDate } from "@/ui/format"
import { roleLabel, statusLabel } from "@/ui/labels"
import { Pagination } from "@/ui/pagination"
import { PersonCell } from "@/ui/person-cell"
import { buildHref, pageParam, pageSizeParam, textParam, type SearchParams } from "@/ui/query"
import { RecordsTable } from "@/ui/records-table"
import { RoleShell } from "@/ui/role-shell"
import { SearchField } from "@/ui/search-field"
import { StatusBadge } from "@/ui/status-badge"

const PATH = "/admin/users"
const WIDE = "hidden md:table-cell"

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePagePermission("users.manage")
  const mayChangeRoles = session.permissions.includes("roles.manage")
  const params = await searchParams
  const pageSize = pageSizeParam(params)
  const filters = {
    query: textParam(params, "query"),
    role: textParam(params, "role"),
    status: textParam(params, "status"),
  }
  const [{ roleLabels }, result] = await Promise.all([
    getLiveSchoolConfig(),
    searchAccounts({ ...filters, page: pageParam(params), pageSize }),
  ])
  const filtered = Object.values(filters).some(Boolean)
  const queryParams = { ...filters, pageSize }

  return (
    <RoleShell
      title="Users"
      description={`Everyone with an account. Open a person to see their details and to stop or restore their access${mayChangeRoles ? ", or to change their role" : ""}.`}
      actions={
        <Button href="/admin/users/invite" className="gap-2">
          <UserPlus size={16} aria-hidden="true" />
          Invite staff
        </Button>
      }
    >
      <FilterBar path={PATH} filtered={filtered}>
        <SearchField label="Find a person" placeholder="Name, email or matric number" defaultValue={filters.query} />
        <Field id="role" label="Role">
          <Select id="role" name="role" defaultValue={filters.role ?? ""}>
            <option value="">All roles</option>
            {ROLES.map((role) => (
              <option key={role} value={role}>{roleLabel(role, roleLabels)}</option>
            ))}
          </Select>
        </Field>
        <Field id="status" label="Status">
          <Select id="status" name="status" defaultValue={filters.status ?? ""}>
            <option value="">All statuses</option>
            {ACCOUNT_STATUSES.filter((status) => status !== "retired").map((status) => (
              <option key={status} value={status}>{statusLabel(status)}</option>
            ))}
          </Select>
        </Field>
        <input type="hidden" name="pageSize" value={String(pageSize)} />
      </FilterBar>
      {result.rows.length === 0 ? (
        <EmptyState
          icon={<Users size={28} aria-hidden="true" />}
          title="No people found"
          action={filtered ? <Button href={PATH} variant="secondary">Reset filters</Button> : <Button href="/admin/users/invite">Invite staff</Button>}
        >
          {filtered ? "Check the spelling, or clear the filters to see everyone." : "People appear here after they sign up or accept an invitation."}
        </EmptyState>
      ) : (
        <RecordsTable
          exportFilename="users-selected.csv"
          exportHeaders={["Name", "Email", "Role", "Status", "Joined"]}
          headers={["Person", { label: "Role", className: WIDE }, "Status", { label: "Joined", className: WIDE }]}
          rows={result.rows.map((row) => ({
            id: row.id,
            exportValues: [row.fullName, row.email, roleLabel(row.role, roleLabels), row.status, formatDate(row.createdAt)],
            cells: [
              <PersonCell key="person" href={`${PATH}/${row.id}`} name={row.fullName} detail={row.email} />,
              <span key="role" className={WIDE}>{roleLabel(row.role, roleLabels)}</span>,
              <StatusBadge key="status" status={row.status} />,
              <span key="joined" className={`whitespace-nowrap ${WIDE}`}>{formatDate(row.createdAt)}</span>,
            ],
            actions: [
              { label: "View profile", href: `${PATH}/${row.id}` },
              { label: "Edit record", href: `${PATH}/${row.id}` },
              { label: "Contact", href: `mailto:${row.email}` },
              { label: "Suspend access", href: `${PATH}/${row.id}`, tone: "danger" },
            ],
          }))}
        />
      )}
      <Pagination
        page={result.page}
        pageSize={result.pageSize}
        total={result.total}
        noun={{ one: "person", many: "people" }}
        hrefFor={(page) => buildHref(PATH, { ...queryParams, page })}
        path={PATH}
        params={queryParams}
      />
    </RoleShell>
  )
}
