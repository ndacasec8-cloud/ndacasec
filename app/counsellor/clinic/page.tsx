import { requirePagePermission } from "@/server/auth/page-guards"
import { listClinicQueue } from "@/server/services/clinic"
import { ClinicReviewQueue } from "@/ui/clinic-review-queue"
import { formatDate } from "@/ui/format"
import { academicSummary } from "@/ui/academic-summary"
import { facultyDepartmentFields } from "@/ui/campus-filters"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"

const PATH = "/counsellor/clinic"

export default async function CounsellorClinicPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePagePermission("clinic.review")
  const params = await searchParams
  const filters = {
    query: textParam(params, "query"),
    status: textParam(params, "status"),
    faculty: textParam(params, "faculty"),
    department: textParam(params, "department"),
    level: textParam(params, "level"),
    graduationYear: textParam(params, "graduationYear"),
  }
  const [school, rows] = await Promise.all([
    getLiveSchoolConfig(),
    listClinicQueue(session.account, {
      query: filters.query,
      status: filters.status,
      faculty: filters.faculty,
      department: filters.department,
      level: filters.level,
      graduationYear: filters.graduationYear ? Number(filters.graduationYear) : undefined,
    }),
  ])
  return (
    <RoleShell
      title="CV clinic queue"
      description="Claim a CV, then accept it or ask for a revision. A comment is required and is sent to the student."
    >
      <FilterToolbar
        path={PATH}
        searchPlaceholder="Search clinic cases..."
        values={filters}
        resultCount={rows.length}
        resultLabel="cases"
        fields={[
          {
            key: "status",
            label: "Status",
            type: "select",
            emptyLabel: "All statuses",
            options: [
              { value: "submitted", label: "Submitted" },
              { value: "in_review", label: "In review" },
              { value: "needs_revision", label: "Needs revision" },
              { value: "accepted", label: "Accepted" },
            ],
          },
          ...facultyDepartmentFields(school),
          { key: "level", label: "Level", type: "text", emptyLabel: "Any", placeholder: "For example 400" },
          { key: "graduationYear", label: "Graduation year", type: "text", emptyLabel: "Any", placeholder: "YYYY" },
        ]}
      />
      <ClinicReviewQueue
        initialRows={rows.map((row) => ({
          id: row.id,
          fullName: `${row.fullName} · ${academicSummary(row)}`,
          status: row.status,
          note: row.note,
          reviewComments: null,
          documentId: row.documentId,
          createdAt: formatDate(row.createdAt),
        }))}
      />
    </RoleShell>
  )
}
