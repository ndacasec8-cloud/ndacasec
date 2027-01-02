import { requirePagePermission } from "@/server/auth/page-guards"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { searchSiwes } from "@/server/services/siwes"
import { AdminSiwesManager } from "@/ui/admin-siwes-manager"
import { facultyDepartmentFields } from "@/ui/campus-filters"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"

const PATH = "/admin/siwes"
const SIWES_STATUSES = [
  "requested",
  "request_approved",
  "placement_submitted",
  "placement_confirmed",
  "in_progress",
  "midpoint_done",
  "final_submitted",
  "evaluated",
  "completed",
  "rejected",
] as const

export default async function AdminSiwesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePagePermission("admin.access")
  const params = await searchParams
  const filters = {
    query: textParam(params, "query"),
    faculty: textParam(params, "faculty"),
    department: textParam(params, "department"),
    level: textParam(params, "level"),
    graduationYear: textParam(params, "graduationYear"),
    status: textParam(params, "status"),
    session: textParam(params, "session"),
  }
  const [rows, school] = await Promise.all([
    searchSiwes({
      actor: session.account,
      query: filters.query,
      faculty: filters.faculty,
      department: filters.department,
      level: filters.level,
      graduationYear: filters.graduationYear ? Number(filters.graduationYear) : undefined,
      status: filters.status,
      session: filters.session,
    }),
    getLiveSchoolConfig(),
  ])
  return (
    <RoleShell
      title="Industrial training queue"
      description="Industrial training requests and placements waiting for a centre decision."
    >
      <FilterToolbar
        path={PATH}
        searchPlaceholder="Search students or organisations..."
        values={filters}
        resultCount={rows.length}
        resultLabel="records"
        fields={[
          ...facultyDepartmentFields(school),
          { key: "level", label: "Level", type: "text", emptyLabel: "Any", placeholder: "For example 400" },
          { key: "graduationYear", label: "Graduation year", type: "text", emptyLabel: "Any", placeholder: "YYYY" },
          {
            key: "status",
            label: "Status",
            type: "select",
            emptyLabel: "All statuses",
            options: SIWES_STATUSES.map((status) => ({
              value: status,
              label: status.replaceAll("_", " "),
            })),
          },
          { key: "session", label: "Session", type: "text", emptyLabel: "Any", placeholder: "e.g. 2026/2027" },
        ]}
      />
      <AdminSiwesManager
        initialRows={rows.map((row) => ({
          id: row.id,
          fullName: row.fullName,
          organisationName: row.organisationName,
          faculty: row.faculty,
          department: row.department,
          programme: row.programme,
          level: row.level,
          graduationYear: row.graduationYear,
          academicStatus: row.academicStatus,
          sessionLabel: row.sessionLabel,
          status: row.status,
          remarks: row.remarks,
          files: row.files,
        }))}
        departments={school.departments}
        hideFilters
      />
    </RoleShell>
  )
}
