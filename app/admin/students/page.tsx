import { UserPlus, UserRound } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { searchProfiles } from "@/server/services/profiles"
import { StudentAdminNav } from "@/ui/admin-section-nav"
import { Button } from "@/ui/button"
import { EmptyState } from "@/ui/empty-state"
import { Field, Input, Select } from "@/ui/field"
import { FilterBar } from "@/ui/filter-bar"
import { roleLabel, statusLabel } from "@/ui/labels"
import { Pagination } from "@/ui/pagination"
import { PersonCell } from "@/ui/person-cell"
import { buildHref, pageParam, pageSizeParam, textParam, type SearchParams } from "@/ui/query"
import { RecordsTable } from "@/ui/records-table"
import { RoleShell } from "@/ui/role-shell"
import { SearchField } from "@/ui/search-field"
import { StatusBadge } from "@/ui/status-badge"

const PATH = "/admin/students"
const WIDE = "hidden md:table-cell"

export default async function AdminStudentsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requirePagePermission("users.manage")
  const params = await searchParams
  const completeness = textParam(params, "completeness")
  const pageSize = pageSizeParam(params)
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
      pageSize,
    }),
  ])
  const filtered = Object.values(filters).some(Boolean) || Boolean(year)
  const queryParams = {
    ...filters,
    graduationYear: textParam(params, "graduationYear"),
    pageSize,
  }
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
          <Button href="/admin/verification" className="gap-2">
            <UserPlus size={16} aria-hidden="true" />
            Add student
          </Button>
          <Button href={csvHref} variant="secondary">
            Export records
          </Button>
          <Button href="/admin/students?completeness=incomplete" variant="secondary">
            Filters
          </Button>
        </>
      }
    >
      <StudentAdminNav current={PATH} />
      <FilterBar path={PATH} filtered={filtered}>
        <SearchField label="Find a person" placeholder="Name or email" defaultValue={filters.query} />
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
        <input type="hidden" name="pageSize" value={String(pageSize)} />
      </FilterBar>
      {result.rows.length === 0 ? (
        <EmptyState
          icon={<UserRound size={28} aria-hidden="true" />}
          title="No students or graduates found"
          action={filtered ? <Button href={PATH} variant="secondary">Reset filters</Button> : <Button href="/admin/verification">Open verification</Button>}
        >
          {filtered ? "Change or clear the filters to see more." : "People appear here after they sign up and a profile is started."}
        </EmptyState>
      ) : (
        <RecordsTable
          exportFilename="students-selected.csv"
          exportHeaders={["Name", "Email", "Role", "Department", "Status", "Completeness"]}
          headers={[
            "Person",
            { label: "Department", className: WIDE },
            "Status",
            { label: "Complete", className: WIDE },
          ]}
          rows={result.rows.map((row) => ({
            id: row.accountId,
            exportValues: [
              row.fullName,
              row.email,
              roleLabel(row.role, school.roleLabels),
              row.department || "Not provided",
              row.status,
              String(row.completeness),
            ],
            cells: [
              <PersonCell
                key="person"
                href={`/admin/students/${row.accountId}`}
                name={row.fullName}
                detail={`${roleLabel(row.role, school.roleLabels)} · ${row.email}${row.graduationYear ? ` · ${row.graduationYear}` : ""}`}
                badge={row.status === "unverified" || row.status === "pending_verification" ? { status: row.status } : undefined}
              />,
              <span key="department" className={WIDE}>{row.department || "Not provided"}</span>,
              <StatusBadge key="status" status={row.status} />,
              <span key="complete" className={WIDE}>{row.completeness}%</span>,
            ],
            actions: [
              { label: "View profile", href: `/admin/students/${row.accountId}` },
              { label: "Edit record", href: `/admin/users/${row.accountId}` },
              { label: "Contact", href: `mailto:${row.email}` },
              { label: "Suspend access", href: `/admin/users/${row.accountId}`, tone: "danger" },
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
