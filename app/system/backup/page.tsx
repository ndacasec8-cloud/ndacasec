import { requirePagePermission } from "@/server/auth/page-guards"
import { listBackups } from "@/server/services/backups"
import { BackupPanel } from "@/ui/backup-panel"
import { RoleShell } from "@/ui/role-shell"

export default async function SystemBackupPage() {
  const session = await requirePagePermission("settings.write")
  const rows = await listBackups(session.account)
  return (
    <RoleShell
      title="Backup and recovery"
      description="Export and restore operational data for the centre."
    >
      <BackupPanel
        initialRows={rows.map((row) => ({
          id: row.id,
          status: row.status,
          byteSize: row.byteSize,
          error: row.error,
          startedAt: row.startedAt.toISOString(),
          finishedAt: row.finishedAt ? row.finishedAt.toISOString() : null,
        }))}
      />
    </RoleShell>
  )
}
