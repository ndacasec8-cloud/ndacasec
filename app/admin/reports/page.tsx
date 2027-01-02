import { requirePagePermission } from "@/server/auth/page-guards"
import { manageCategories } from "@/server/services/opportunities"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { buildReport, REPORT_TITLES } from "@/server/services/reports"
import { AdminReportsViewer } from "@/ui/admin-reports-viewer"
import { PageIntro } from "@/ui/page-intro"
import { RoleShell } from "@/ui/role-shell"

export default async function AdminReportsPage() {
  const session = await requirePagePermission("reports.read")
  const [report, school, categories] = await Promise.all([
    buildReport(session.account, "applications"),
    getLiveSchoolConfig(),
    manageCategories.list(),
  ])
  return (
    <RoleShell title="Reports">
      <PageIntro>
        Choose a report, narrow it by date, department, type, or graduation year, then download every matching row.
      </PageIntro>
      <AdminReportsViewer
        titles={REPORT_TITLES}
        initialKey="applications"
        initialReport={report}
        departments={school.departments}
        categories={categories.map((category) => ({ slug: category.slug, name: category.name }))}
      />
    </RoleShell>
  )
}
