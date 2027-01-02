import { requirePagePermission } from "@/server/auth/page-guards"
import { listMentoringReports } from "@/server/services/alumni-campus"
import { StudentAdminNav } from "@/ui/admin-section-nav"
import { MentoringReports } from "@/ui/mentoring-reports"
import { PageIntro } from "@/ui/page-intro"
import { RoleShell } from "@/ui/role-shell"

export default async function AdminMentoringPage() {
  const session = await requirePagePermission("users.manage")
  const rows = await listMentoringReports(session.account).catch(() => [])
  return (
    <RoleShell title="Mentoring reports">
      <StudentAdminNav current="/admin/mentoring" />
      <PageIntro>People report mentoring that felt unsafe or abusive. Close a report after you have dealt with it. The reason is kept in the audit trail.</PageIntro>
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
