import { requirePagePermission } from "@/server/auth/page-guards"
import { listImportHistory, listPendingCases } from "@/server/services/verification"
import { RoleShell } from "@/ui/role-shell"
import { VerificationManager } from "@/ui/verification-manager"

export default async function AdminVerificationPage() {
  await requirePagePermission("users.manage")
  const [cases, imports] = await Promise.all([listPendingCases(), listImportHistory()])
  return (
    <RoleShell title="Verification queue">
      <VerificationManager
        initialCases={cases.map((row) => ({
          ...row,
          createdAt: row.createdAt.toISOString(),
        }))}
        initialImports={imports.map((job) => ({
          id: job.id,
          kind: job.kind,
          totalRows: job.acceptedCount + job.rejectedCount,
          acceptedRows: job.acceptedCount,
          rejectedRows: job.rejectedCount,
          createdAt: job.createdAt.toISOString(),
        }))}
      />
    </RoleShell>
  )
}
