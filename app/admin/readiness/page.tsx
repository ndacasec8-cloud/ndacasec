import { BarChart3, CheckCircle2, GraduationCap, Users } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import { outcomeSummary, readinessRollup } from "@/server/services/alumni-campus"
import { StudentAdminNav } from "@/ui/admin-section-nav"
import { RoleShell } from "@/ui/role-shell"
import { StatCard } from "@/ui/stat-card"
import { Table } from "@/ui/table"

export default async function AdminReadinessPage() {
  const session = await requirePagePermission("reports.read")
  const [readiness, outcomes] = await Promise.all([
    readinessRollup(session.account).catch(() => ({ schoolAverage: 0, departments: [], rules: "" })),
    outcomeSummary(session.account).catch(() => ({ invited: 0, submitted: 0, responseRate: 0, rows: [] })),
  ])

  const totalStudents = readiness.departments.reduce((sum, row) => sum + row.count, 0)
  const byDestination = outcomes.rows.reduce<Record<string, number>>((acc, row) => {
    const key = row.destination ?? "unspecified"
    acc[key] = (acc[key] ?? 0) + 1
    return acc
  }, {})

  return (
    <RoleShell title="Readiness & Graduate Outcomes">
      <StudentAdminNav current="/admin/readiness" />
      <div className="space-y-8">
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Department readiness roll-up</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="School average readiness" value={`${readiness.schoolAverage}%`} icon={<BarChart3 size={20} aria-hidden="true" />} />
            <StatCard label="Departments measured" value={readiness.departments.length} icon={<GraduationCap size={20} aria-hidden="true" />} />
            <StatCard label="Students scored" value={totalStudents} icon={<Users size={20} aria-hidden="true" />} />
          </div>
          <Table headers={["Department", "Students", "Average score"]}>
            {readiness.departments.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-3 py-6 text-center text-sm text-gray-500">
                  No readiness scores recorded yet.
                </td>
              </tr>
            ) : (
              readiness.departments.map((row) => (
                <tr key={row.department} className="border-t border-[var(--color-border)]">
                  <td className="px-3 py-3 font-medium text-gray-900">{row.department}</td>
                  <td className="px-3 py-3">{row.count}</td>
                  <td className="px-3 py-3 font-semibold">{row.average}%</td>
                </tr>
              ))
            )}
          </Table>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Graduate outcomes summary</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Invited alumni" value={outcomes.invited} icon={<Users size={20} aria-hidden="true" />} />
            <StatCard label="Submitted surveys" value={outcomes.submitted} icon={<CheckCircle2 size={20} aria-hidden="true" />} />
            <StatCard label="Response rate" value={`${outcomes.responseRate}%`} icon={<BarChart3 size={20} aria-hidden="true" />} />
          </div>
          <Table headers={["Destination", "Responses"]}>
            {Object.keys(byDestination).length === 0 ? (
              <tr>
                <td colSpan={2} className="px-3 py-6 text-center text-sm text-gray-500">
                  No graduate outcome responses yet.
                </td>
              </tr>
            ) : (
              Object.entries(byDestination).map(([destination, count]) => (
                <tr key={destination} className="border-t border-[var(--color-border)]">
                  <td className="px-3 py-3 font-medium text-gray-900">{destination.replaceAll("_", " ")}</td>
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
