import { BarChart3, CheckCircle2, GraduationCap, Users } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import { outcomeSummary, readinessRollup } from "@/server/services/alumni-campus"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"
import { StatCard } from "@/ui/stat-card"
import { Table } from "@/ui/table"

const PATH = "/admin/readiness"

export default async function AdminReadinessPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePagePermission("reports.read")
  const params = await searchParams
  const filters = {
    query: textParam(params, "query"),
  }
  const term = filters.query?.trim().toLowerCase() ?? ""
  const [readiness, outcomes] = await Promise.all([
    readinessRollup(session.account).catch(() => ({ schoolAverage: 0, departments: [], rules: "" })),
    outcomeSummary(session.account).catch(() => ({ invited: 0, submitted: 0, responseRate: 0, rows: [] })),
  ])

  const departments = term
    ? readiness.departments.filter((row) => row.department.toLowerCase().includes(term))
    : readiness.departments
  const totalStudents = readiness.departments.reduce((sum, row) => sum + row.count, 0)
  const byDestination = outcomes.rows.reduce<Record<string, number>>((acc, row) => {
    const key = row.destination ?? "unspecified"
    if (term && !key.toLowerCase().includes(term)) return acc
    acc[key] = (acc[key] ?? 0) + 1
    return acc
  }, {})

  return (
    <RoleShell
      title="Readiness & Graduate Outcomes"
      description="Department readiness and graduate destination responses."
    >
      <FilterToolbar
        path={PATH}
        searchPlaceholder="Search departments or destinations..."
        values={filters}
        resultCount={departments.length + Object.keys(byDestination).length}
        resultLabel="rows"
        fields={[]}
      />
      <div className="space-y-8">
        <section className="space-y-4">
          <h2 className="text-base font-semibold text-[var(--color-heading)]">Faculty and department readiness roll-up</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="School average readiness" value={`${readiness.schoolAverage}%`} icon={<BarChart3 size={20} aria-hidden="true" />} />
            <StatCard label="Departments measured" value={readiness.departments.length} icon={<GraduationCap size={20} aria-hidden="true" />} />
            <StatCard label="Students scored" value={totalStudents} icon={<Users size={20} aria-hidden="true" />} />
          </div>
          <Table headers={["Faculty and department", "Students", "Average score"]}>
            {departments.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-3 py-6 text-center type-help">
                  No readiness scores match these filters.
                </td>
              </tr>
            ) : (
              departments.map((row) => (
                <tr key={row.department} className="border-t border-[var(--color-border)]">
                  <td className="px-3 py-3 font-medium text-[var(--color-heading)]">{row.department}</td>
                  <td className="px-3 py-3">{row.count}</td>
                  <td className="px-3 py-3 font-semibold">{row.average}%</td>
                </tr>
              ))
            )}
          </Table>
        </section>

        <section className="space-y-4">
          <h2 className="text-base font-semibold text-[var(--color-heading)]">Graduate outcomes summary</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Invited alumni" value={outcomes.invited} icon={<Users size={20} aria-hidden="true" />} />
            <StatCard label="Submitted surveys" value={outcomes.submitted} icon={<CheckCircle2 size={20} aria-hidden="true" />} />
            <StatCard label="Response rate" value={`${outcomes.responseRate}%`} icon={<BarChart3 size={20} aria-hidden="true" />} />
          </div>
          <Table headers={["Destination", "Responses"]}>
            {Object.keys(byDestination).length === 0 ? (
              <tr>
                <td colSpan={2} className="px-3 py-6 text-center type-help">
                  No graduate outcome responses match these filters.
                </td>
              </tr>
            ) : (
              Object.entries(byDestination).map(([destination, count]) => (
                <tr key={destination} className="border-t border-[var(--color-border)]">
                  <td className="px-3 py-3 font-medium text-[var(--color-heading)]">{destination.replaceAll("_", " ")}</td>
                  <td className="px-3 py-3">{count}</td>
                </tr>
              ))
            )}
          </Table>
        </section>
      </div>
    </RoleShell>
  )
}
