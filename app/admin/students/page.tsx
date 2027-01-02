import { UserRound } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { searchProfiles } from "@/server/services/profiles"
import { StudentAdminNav } from "@/ui/admin-section-nav"
import { EmptyState } from "@/ui/empty-state"
import { Field, Input, Select } from "@/ui/field"
import { FilterBar } from "@/ui/filter-bar"
import { roleLabel, statusLabel } from "@/ui/labels"
import { LinkedCell } from "@/ui/linked-cell"
import { Button } from "@/ui/button"
import { Pagination } from "@/ui/pagination"
import { buildHref, pageParam, textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

const PATH = "/admin/students"
const WIDE = "hidden md:table-cell"

export default async function AdminStudentsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requirePagePermission("users.manage")
  const params = await searchParams
  const completeness = textParam(params, "completeness")
  const filters = {
    query: textParam(params, "query"),
    department: textParam(params, "department"),
    level: textParam(params, "level"),
    status: textParam(params, "status"),
    verification: textParam(params, "verification"),
    role: textParam(params, "role"),
    academicStatus: textParam(params, "academicStatus"),
    completeness,
  }
  const graduationYear = Number(textParam(params, "graduationYear") ?? "")
  const year = Number.isInteger(graduationYear) && graduationYear > 1900 ? graduationYear : undefined
  const [school, result] = await Promise.all([
    getLiveSchoolConfig(),
    searchProfiles({
      query: filters.query,
      department: filters.department,
      level: filters.level,
      status: filters.status,
      verification: filters.verification,
      role: filters.role,
      academicStatus: filters.academicStatus,
      graduationYear: year,
      maxCompleteness: completeness === "incomplete" ? 99 : undefined,
      page: pageParam(params),
      pageSize: 20,
    }),
  ])
  const filtered = Object.values(filters).some(Boolean) || Boolean(year)
  const csvHref = buildHref("/api/admin/profiles", {
    ...filters,
    graduationYear: year,
    maxCompleteness: completeness === "incomplete" ? 99 : undefined,
    format: "csv",
  })

  return (
    <RoleShell
      title="Students and graduates"
      description="Student and graduate records, separate from staff accounts. Open a person to see the profile, documents, and account actions."
      actions={
        <>
          <Button href="/admin/verification" variant="secondary">Verification</Button>
          <Button href={csvHref} variant="secondary">Export records</Button>
        </>
      }
    >
      <StudentAdminNav current={PATH} />
      <FilterBar path={PATH} filtered={filtered}>
        <Field id="query" label="Find a person">
          <Input id="query" name="query" type="search" placeholder="Name or email" defaultValue={filters.query} />
        </Field>
        <Field id="role" label="Role">
          <Select id="role" name="role" defaultValue={filters.role ?? ""}>
            <option value="">Students and graduates</option>
            <option value="student">Students</option>
            <option value="alumni">Graduates</option>
          </Select>
        </Field>
        <Field id="department" label="Department">
          <Select id="department" name="department" defaultValue={filters.department ?? ""}>
            <option value="">All departments</option>
            {school.departments.map((department) => (
              <option key={department} value={department}>{department}</option>
            ))}
          </Select>
        </Field>
        <Field id="status" label="Access">
          <Select id="status" name="status" defaultValue={filters.status ?? ""}>
            <option value="">All statuses</option>
            {["active", "pending_verification", "rejected", "suspended", "deactivated", "unverified"].map((status) => (
              <option key={status} value={status}>{statusLabel(status)}</option>
            ))}
          </Select>
        </Field>
        <Field id="verification" label="Verification">
          <Select id="verification" name="verification" defaultValue={filters.verification ?? ""}>
            <option value="">Any verification</option>
            <option value="waiting">Waiting for a decision</option>
            <option value="unverified">Email not confirmed</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
          </Select>
        </Field>
        <Field id="academicStatus" label="Academic status">
          <Select id="academicStatus" name="academicStatus" defaultValue={filters.academicStatus ?? ""}>
            <option value="">Any academic status</option>
            <option value="current_student">Current student</option>
            <option value="graduated">Graduated</option>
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
        <EmptyState icon={<UserRound size={28} aria-hidden="true" />} title="No students or graduates found">
          {filtered ? "Change or clear the filters to see more." : "People appear here after they sign up and a profile is started."}
        </EmptyState>
      ) : (
        <Table headers={["Person", { label: "Department", className: WIDE }, "Status", { label: "Complete", className: WIDE }, "Actions"]}>
          {result.rows.map((row) => (
            <tr key={row.accountId} className="border-t border-[var(--color-border)]">
              <LinkedCell
                href={`/admin/students/${row.accountId}`}
                title={row.fullName}
                detail={`${roleLabel(row.role, school.roleLabels)} · ${row.email}${row.graduationYear ? ` · ${row.graduationYear}` : ""}`}
              />
              <td className={`px-3 py-2 ${WIDE}`}>{row.department || "Not provided"}</td>
              <td className="px-3 py-2"><StatusBadge status={row.status} /></td>
              <td className={`px-3 py-2 ${WIDE}`}>{row.completeness}%</td>
              <td className="px-3 py-2">
                <div className="flex flex-wrap gap-2">
                  <Button href={`/admin/students/${row.accountId}`} variant="secondary">View profile</Button>
                  <Button href={`/admin/users/${row.accountId}`} variant="secondary">Edit record</Button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination
        page={result.page}
        pageSize={result.pageSize}
        total={result.total}
        noun={{ one: "person", many: "people" }}
        hrefFor={(page) => buildHref(PATH, { ...filters, graduationYear: textParam(params, "graduationYear"), page })}
      />
    </RoleShell>
  )
}
