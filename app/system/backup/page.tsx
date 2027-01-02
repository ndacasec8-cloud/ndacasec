import { requirePagePermission } from "@/server/auth/page-guards"
import { listBackups } from "@/server/services/backups"
import { BackupPanel } from "@/ui/backup-panel"
import { PageIntro } from "@/ui/page-intro"
import { RoleShell } from "@/ui/role-shell"

export default async function SystemBackupPage() {
  const session = await requirePagePermission("settings.write")
  const rows = await listBackups(session.account)
  return (
    <RoleShell title="Backup and recovery">
      <PageIntro>
        A daily worker job writes a database dump to private storage. Download a completed dump only when you need to
        restore. Uploaded files stay in object storage and are recovered with the bucket restore procedure.
      </PageIntro>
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
