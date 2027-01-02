import { UserRound } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { searchProfiles } from "@/server/services/profiles"
import { EmptyState } from "@/ui/empty-state"
import { Field, Input, Select } from "@/ui/field"
import { FilterBar } from "@/ui/filter-bar"
import { roleLabel, statusLabel } from "@/ui/labels"
import { LinkedCell } from "@/ui/linked-cell"
import { PageIntro } from "@/ui/page-intro"
import { Pagination } from "@/ui/pagination"
import { buildHref, pageParam, textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

const PATH = "/admin/profiles"
const WIDE = "hidden md:table-cell"

export default async function AdminProfilesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requirePagePermission("users.manage")
  const params = await searchParams
  const completeness = textParam(params, "completeness")
  const filters = {
    query: textParam(params, "query"),
    department: textParam(params, "department"),
    level: textParam(params, "level"),
    status: textParam(params, "status"),
    completeness,
  }
  const graduationYear = Number(textParam(params, "graduationYear") ?? "")
  const [school, result] = await Promise.all([
    getLiveSchoolConfig(),
    searchProfiles({
      query: filters.query,
      department: filters.department,
      level: filters.level,
      status: filters.status,
      graduationYear: Number.isInteger(graduationYear) && graduationYear > 1900 ? graduationYear : undefined,
      maxCompleteness: completeness === "incomplete" ? 99 : undefined,
      page: pageParam(params),
      pageSize: 20,
    }),
  ])
  const filtered = Object.values(filters).some(Boolean) || Boolean(textParam(params, "graduationYear"))

  return (
    <RoleShell title="Profiles">
      <PageIntro>
        Student and graduate profiles. Open a person to see their account. Incomplete profiles cannot apply while that rule is turned on.
      </PageIntro>
      <FilterBar path={PATH} filtered={filtered}>
        <Field id="query" label="Find a person">
          <Input id="query" name="query" type="search" placeholder="Name or email" defaultValue={filters.query} />
        </Field>
        <Field id="department" label="Department">
          <Select id="department" name="department" defaultValue={filters.department ?? ""}>
            <option value="">All departments</option>
            {school.departments.map((department) => (
              <option key={department} value={department}>{department}</option>
            ))}
          </Select>
        </Field>
        <Field id="status" label="Account status">
          <Select id="status" name="status" defaultValue={filters.status ?? ""}>
            <option value="">All statuses</option>
            {["active", "pending_verification", "rejected", "suspended", "deactivated"].map((status) => (
              <option key={status} value={status}>{statusLabel(status)}</option>
            ))}
          </Select>
        </Field>
        <Field id="completeness" label="Profile">
          <Select id="completeness" name="completeness" defaultValue={filters.completeness ?? ""}>
            <option value="">All profiles</option>
            <option value="incomplete">Not complete</option>
          </Select>
        </Field>
        <Field id="level" label="Level">
          <Input id="level" name="level" placeholder="For example 400" defaultValue={filters.level} />
        </Field>
        <Field id="graduationYear" label="Graduation year">
          <Input id="graduationYear" name="graduationYear" inputMode="numeric" defaultValue={textParam(params, "graduationYear")} />
        </Field>
      </FilterBar>
      {result.rows.length === 0 ? (
        <EmptyState icon={<UserRound size={28} aria-hidden="true" />} title="No profiles found">
          {filtered ? "Change or clear the filters to see more." : "Profiles appear here after students and graduates sign up."}
        </EmptyState>
      ) : (
        <Table headers={["Person", { label: "Department", className: WIDE }, "Status", { label: "Complete", className: WIDE }]}>
          {result.rows.map((row) => (
            <tr key={row.accountId} className="border-t border-gray-200">
              <LinkedCell href={`/admin/users/${row.accountId}`} title={row.fullName} detail={`${roleLabel(row.role, school.roleLabels)} · ${row.email}`} />
              <td className={`px-4 py-3 ${WIDE}`}>{row.department || "Not provided"}</td>
              <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
              <td className={`px-4 py-3 ${WIDE}`}>{row.completeness}%</td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination
        page={result.page}
        pageSize={result.pageSize}
        total={result.total}
        noun={{ one: "profile", many: "profiles" }}
        hrefFor={(page) => buildHref(PATH, { ...filters, graduationYear: textParam(params, "graduationYear"), page })}
      />
    </RoleShell>
  )
}
