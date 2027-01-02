import { requirePagePermission } from "@/server/auth/page-guards"
import { listMentoringReports } from "@/server/services/alumni-campus"
import { MentoringReports } from "@/ui/mentoring-reports"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"

const PATH = "/admin/mentoring"

export default async function AdminMentoringPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePagePermission("users.manage")
  const params = await searchParams
  const filters = {
    query: textParam(params, "query"),
    status: textParam(params, "status"),
  }
  const rows = await listMentoringReports(session.account, filters).catch(() => [])
  return (
    <RoleShell
      title="Mentoring reports"
      description="People report mentoring that felt unsafe or abusive. Close a report after you have dealt with it."
    >
      <FilterToolbar
        path={PATH}
        searchPlaceholder="Search mentoring reports..."
        values={filters}
        resultCount={rows.length}
        resultLabel="reports"
        fields={[
          {
            key: "status",
            label: "Status",
            type: "select",
            emptyLabel: "All statuses",
            options: [
              { value: "open", label: "Open" },
              { value: "closed", label: "Closed" },
            ],
          },
        ]}
      />
      <MentoringReports
        initialRows={rows.map((row) => ({
          id: row.id,
          reason: row.reason,
          status: row.status,
          createdAt: row.createdAt.toISOString(),
          reporterName: row.reporterName,
          reporterEmail: row.reporterEmail,
          about: row.reportedName ?? (row.mentoringRequestId ? "Mentoring request" : "Not named"),
        }))}
      />
    </RoleShell>
  )
}
