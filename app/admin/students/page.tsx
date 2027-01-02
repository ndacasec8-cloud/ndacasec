import { UserPlus, UserRound } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { searchProfiles } from "@/server/services/profiles"
import { StudentAdminNav } from "@/ui/admin-section-nav"
import { Button } from "@/ui/button"
import { EmptyState } from "@/ui/empty-state"
import { academicSummary } from "@/ui/academic-summary"
import { facultyDepartmentFields } from "@/ui/campus-filters"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { roleLabel, statusLabel } from "@/ui/labels"
import { Pagination } from "@/ui/pagination"
import { PersonCell } from "@/ui/person-cell"
import { buildHref, pageParam, pageSizeParam, textParam, type SearchParams } from "@/ui/query"
import { RecordsTable } from "@/ui/records-table"
import { RoleShell } from "@/ui/role-shell"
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
    faculty: textParam(params, "faculty"),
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
      faculty: filters.faculty,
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
        </>
      }
    >
      <StudentAdminNav current={PATH} />
      <FilterToolbar
        path={PATH}
        searchPlaceholder="Search students and graduates..."
        values={{
          query: filters.query,
          role: filters.role,
          faculty: filters.faculty,
          department: filters.department,
          status: filters.status,
          verification: filters.verification,
          academicStatus: filters.academicStatus,
          completeness: filters.completeness,
          level: filters.level,
          graduationYear: textParam(params, "graduationYear"),
        }}
        preserve={{ pageSize }}
        resultCount={result.total}
        resultLabel="records"
        fields={[
          {
            key: "role",
            label: "Type",
            type: "select",
            emptyLabel: "All",
            options: [
              { value: "student", label: "Students" },
              { value: "alumni", label: "Graduates" },
            ],
          },
          ...facultyDepartmentFields(school),
          {
            key: "status",
            label: "Status",
            type: "select",
            emptyLabel: "All",
            options: ["active", "pending_verification", "rejected", "suspended", "deactivated", "unverified"].map((status) => ({
              value: status,
              label: statusLabel(status),
            })),
          },
          {
            key: "verification",
            label: "Verification",
            type: "select",
            emptyLabel: "Any",
            options: [
              { value: "waiting", label: "Waiting for a decision" },
              { value: "unverified", label: "Email not confirmed" },
              { value: "verified", label: "Verified" },
              { value: "rejected", label: "Rejected" },
            ],
          },
          {
            key: "academicStatus",
            label: "Academic status",
            type: "select",
            emptyLabel: "Any",
            options: [
              { value: "current_student", label: "Current student" },
              { value: "graduated", label: "Graduated" },
            ],
          },
          {
            key: "completeness",
            label: "Profile",
            type: "select",
            emptyLabel: "All",
            options: [{ value: "incomplete", label: "Not complete" }],
          },
          { key: "level", label: "Level", type: "text", emptyLabel: "Any", placeholder: "For example 400" },
          { key: "graduationYear", label: "Graduation year", type: "text", emptyLabel: "Any", placeholder: "YYYY" },
        ]}
      />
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
          exportHeaders={["Name", "Email", "Role", "Faculty", "Department", "Programme", "Level", "Graduation year", "Academic status", "Status", "Completeness"]}
          headers={[
            "Person",
            { label: "Academic details", className: WIDE },
            "Status",
            { label: "Complete", className: WIDE },
          ]}
          rows={result.rows.map((row) => ({
            id: row.accountId,
            exportValues: [
              row.fullName,
              row.email,
              roleLabel(row.role, school.roleLabels),
              row.faculty || "Not provided",
              row.department || "Not provided",
              row.programme || "Not provided",
              row.level || "Not provided",
              row.graduationYear == null ? "Not provided" : String(row.graduationYear),
              row.academicStatus || "Not provided",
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
              <span key="academic" className={WIDE}>{academicSummary(row)}</span>,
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
