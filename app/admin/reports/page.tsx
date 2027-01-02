import { requirePagePermission } from "@/server/auth/page-guards"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { buildReport, REPORT_TITLES } from "@/server/services/reports"
import { AdminReportsViewer } from "@/ui/admin-reports-viewer"
import { RoleShell } from "@/ui/role-shell"

export default async function AdminReportsPage() {
  const session = await requirePagePermission("reports.read")
  const [report, school] = await Promise.all([
    buildReport(session.account, "applications"),
    getLiveSchoolConfig(),
  ])
  return (
    <RoleShell title="Reports">
      <AdminReportsViewer
        titles={REPORT_TITLES}
        initialKey="applications"
        initialReport={report}
        departments={school.departments}
      />
    </RoleShell>
  )
}
