import { requirePagePermission } from "@/server/auth/page-guards"
import { listAdminSeasons, listApprovedSeasonEmployers } from "@/server/services/seasons"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { AdminSeasonsManager } from "@/ui/admin-seasons-manager"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"

const PATH = "/admin/seasons"

export default async function AdminSeasonsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePagePermission("opportunities.manage")
  const params = await searchParams
  const filters = {
    query: textParam(params, "query"),
    status: textParam(params, "status"),
  }
  const [rows, employers, school] = await Promise.all([
    listAdminSeasons(session.account, filters),
    listApprovedSeasonEmployers(session.account),
    getLiveSchoolConfig(),
  ])
  return (
    <RoleShell
      title="Graduate-trainee seasons"
      description="Graduate-trainee seasons and the employers and opportunities attached to each one."
    >
      <FilterToolbar
        path={PATH}
        searchPlaceholder="Search seasons..."
        values={filters}
        resultCount={rows.length}
        resultLabel="seasons"
        fields={[
          {
            key: "status",
            label: "Status",
            type: "select",
            emptyLabel: "All statuses",
            options: [
              { value: "draft", label: "Draft" },
              { value: "open", label: "Open" },
              { value: "closed", label: "Closed" },
            ],
          },
        ]}
      />
      <AdminSeasonsManager
        employers={employers}
        faculties={school.faculties}
        initialRows={rows.map((row) => ({
          id: row.id,
          name: row.name,
          status: row.status,
          startsAt: row.startsAt.toISOString(),
          endsAt: row.endsAt.toISOString(),
          eligibility: (row.eligibility ?? {}) as Record<string, unknown>,
          organisationIds: row.organisationIds,
        }))}
      />
    </RoleShell>
  )
}
