import { requirePagePermission } from "@/server/auth/page-guards"
import { listDirectoryForStaff } from "@/server/services/alumni-campus"
import { listPrivacyQueue } from "@/server/services/privacy"
import { StudentAdminNav } from "@/ui/admin-section-nav"
import { AdminPrivacyManager } from "@/ui/admin-privacy-manager"
import { RoleShell } from "@/ui/role-shell"

export default async function AdminPrivacyPage() {
  const session = await requirePagePermission("users.manage")
  const [privacy, directory] = await Promise.all([
    listPrivacyQueue(session.account).catch(() => []),
    listDirectoryForStaff(session.account).catch(() => []),
  ])
  return (
    <RoleShell title="Privacy and directory">
      <StudentAdminNav current="/admin/privacy" />
      <AdminPrivacyManager
        initialPrivacy={privacy.map((row) => ({
          id: row.id,
          accountId: row.accountId,
          fullName: row.fullName,
          email: row.email,
          kind: row.kind,
          status: row.status,
          details: row.details,
          outcome: row.outcome,
          createdAt: row.createdAt.toISOString(),
        }))}
        initialDirectory={directory.map((row) => ({
          accountId: row.accountId,
          fullName: row.fullName,
          department: row.department,
          graduationYear: row.graduationYear,
          sector: row.sector,
          hidden: row.hiddenByStaff,
        }))}
      />
    </RoleShell>
  )
}
