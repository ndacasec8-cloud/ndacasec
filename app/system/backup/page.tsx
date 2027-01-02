import { requirePagePermission } from "@/server/auth/page-guards"
import { listBackups } from "@/server/services/backups"
import { BackupPanel } from "@/ui/backup-panel"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"

const PATH = "/system/backup"

export default async function SystemBackupPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePagePermission("settings.write")
  const params = await searchParams
  const filters = {
    query: textParam(params, "query"),
    status: textParam(params, "status"),
  }
  const rows = await listBackups(session.account, filters)
  return (
    <RoleShell
      title="Backup and recovery"
      description="Export and restore operational data for the centre."
    >
      <FilterToolbar
        path={PATH}
        searchPlaceholder="Search backups..."
        values={filters}
        resultCount={rows.length}
        resultLabel="backups"
        fields={[
          {
            key: "status",
            label: "Status",
            type: "select",
            emptyLabel: "All statuses",
            options: [
              { value: "running", label: "Running" },
              { value: "completed", label: "Completed" },
              { value: "failed", label: "Failed" },
            ],
          },
        ]}
      />
      <BackupPanel
        key={`${filters.query ?? ""}:${filters.status ?? ""}`}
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
