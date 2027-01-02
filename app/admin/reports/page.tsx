import { requirePagePermission } from "@/server/auth/page-guards"
import { manageCategories } from "@/server/services/opportunities"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { buildReport, REPORT_TITLES, type ReportKey } from "@/server/services/reports"
import { AdminReportsViewer } from "@/ui/admin-reports-viewer"
import { facultyDepartmentFields } from "@/ui/campus-filters"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"

const PATH = "/admin/reports"

const isReportKey = (value: string | undefined): value is ReportKey =>
  Boolean(value && value in REPORT_TITLES)

export default async function AdminReportsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePagePermission("reports.read")
  const params = await searchParams
  const keyParam = textParam(params, "key")
  const key: ReportKey = isReportKey(keyParam) ? keyParam : "applications"
  const filters = {
    key,
    query: textParam(params, "query"),
    from: textParam(params, "from"),
    to: textParam(params, "to"),
    faculty: textParam(params, "faculty"),
    department: textParam(params, "department"),
    level: textParam(params, "level"),
    category: textParam(params, "category"),
    status: textParam(params, "status"),
    year: textParam(params, "year"),
  }
  const [report, school, categories] = await Promise.all([
    buildReport(session.account, key, {
      from: filters.from,
      to: filters.to,
      faculty: filters.faculty,
      department: filters.department,
      level: filters.level,
      category: filters.category,
      status: filters.status ?? filters.query,
      year: filters.year,
    }),
    getLiveSchoolConfig(),
    manageCategories.list(),
  ])
  return (
    <RoleShell
      title="Reports"
      description="Choose a report, narrow it by date, department, type, or graduation year, then download every matching row."
    >
      <FilterToolbar
        path={PATH}
        searchPlaceholder="Filter by status..."
        searchKey="status"
        values={filters}
        resultCount={report.total}
        resultLabel="records"
        fields={[
          {
            key: "key",
            label: "Report",
            type: "select",
            emptyLabel: "Applications",
            options: Object.entries(REPORT_TITLES).map(([value, label]) => ({ value, label })),
          },
          { key: "from", label: "From date", type: "date", emptyLabel: "Any start" },
          { key: "to", label: "To date", type: "date", emptyLabel: "Any end" },
          ...facultyDepartmentFields(school),
          { key: "level", label: "Level", type: "text", emptyLabel: "Any", placeholder: "For example 400" },
          {
            key: "category",
            label: "Opportunity type",
            type: "select",
            emptyLabel: "All types",
            options: categories.map((category) => ({ value: category.slug, label: category.name })),
          },
          {
            key: "year",
            label: "Graduation year",
            type: "text",
            placeholder: "e.g. 2025",
            emptyLabel: "Any year",
          },
        ]}
      />
      <AdminReportsViewer
        titles={REPORT_TITLES}
        selectedKey={key}
        report={report}
        filterQuery={{
          key,
          from: filters.from,
          to: filters.to,
          faculty: filters.faculty,
          department: filters.department,
          level: filters.level,
          category: filters.category,
          status: filters.status ?? filters.query,
          year: filters.year,
        }}
      />
    </RoleShell>
  )
}
