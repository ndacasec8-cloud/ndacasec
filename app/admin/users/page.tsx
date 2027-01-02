import { UserPlus, Users } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import { ACCOUNT_STATUSES, ROLES } from "@/server/auth/roles"
import { searchAccounts } from "@/server/services/account-admin"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { Button } from "@/ui/button"
import { EmptyState } from "@/ui/empty-state"
import { Field, Input, Select } from "@/ui/field"
import { FilterBar } from "@/ui/filter-bar"
import { formatDate } from "@/ui/format"
import { roleLabel, statusLabel } from "@/ui/labels"
import { LinkedCell } from "@/ui/linked-cell"
import { PageIntro } from "@/ui/page-intro"
import { Pagination } from "@/ui/pagination"
import { buildHref, pageParam, textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

const PATH = "/admin/users"
const WIDE = "hidden md:table-cell"

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePagePermission("users.manage")
  const mayChangeRoles = session.permissions.includes("roles.manage")
  const params = await searchParams
  const filters = {
    query: textParam(params, "query"),
    role: textParam(params, "role"),
    status: textParam(params, "status"),
  }
  const [{ roleLabels }, result] = await Promise.all([
    getLiveSchoolConfig(),
    searchAccounts({ ...filters, page: pageParam(params), pageSize: 20 }),
  ])
  const filtered = Object.values(filters).some(Boolean)

  return (
    <RoleShell title="Users">
      <PageIntro
        action={
          <Button href="/admin/users/invite" className="gap-2 text-sm">
            <UserPlus size={18} aria-hidden="true" />
            Invite staff
          </Button>
        }
      >
        Everyone with an account. Open a person to see their details and to stop or restore their access{mayChangeRoles ? ", or to change their role" : ""}.
      </PageIntro>
      <FilterBar path={PATH} filtered={filtered}>
        <Field id="query" label="Find a person">
          <Input id="query" name="query" type="search" placeholder="Name, email or matric number" defaultValue={filters.query} />
        </Field>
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
      </FilterBar>
      {result.rows.length === 0 ? (
        <EmptyState icon={<Users size={28} aria-hidden="true" />} title="No people found">
          {filtered ? "Check the spelling, or clear the filters to see everyone." : "People appear here after they sign up or accept an invitation."}
        </EmptyState>
      ) : (
        <Table headers={["Person", { label: "Role", className: WIDE }, "Status", { label: "Joined", className: WIDE }]}>
          {result.rows.map((row) => (
            <tr key={row.id} className="border-t border-gray-200">
              <LinkedCell href={`${PATH}/${row.id}`} title={row.fullName} detail={row.email} />
              <td className={`px-4 py-3 ${WIDE}`}>{roleLabel(row.role, roleLabels)}</td>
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
        noun={{ one: "person", many: "people" }}
        hrefFor={(page) => buildHref(PATH, { ...filters, page })}
      />
    </RoleShell>
  )
}
