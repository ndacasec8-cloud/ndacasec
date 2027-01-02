import { requirePagePermission } from "@/server/auth/page-guards"
import { listDirectoryForStaff } from "@/server/services/alumni-campus"
import { listConnectionsForStaff } from "@/server/services/alumni-connect"
import { listPrivacyQueue } from "@/server/services/privacy"
import { AdminPrivacyManager } from "@/ui/admin-privacy-manager"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"

const PATH = "/admin/privacy"

export default async function AdminPrivacyPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePagePermission("users.manage")
  const params = await searchParams
  const filters = {
    query: textParam(params, "query"),
    status: textParam(params, "status"),
    kind: textParam(params, "kind"),
  }
  const [privacy, directory, connections] = await Promise.all([
    listPrivacyQueue(session.account, filters).catch(() => []),
    listDirectoryForStaff(session.account).catch(() => []),
    listConnectionsForStaff(session.account).catch(() => []),
  ])
  return (
    <RoleShell
      title="Privacy and directory"
      description="Review privacy requests and show or hide alumni directory entries."
    >
      <FilterToolbar
        path={PATH}
        searchPlaceholder="Search privacy requests..."
        values={filters}
        resultCount={privacy.length}
        resultLabel="requests"
        fields={[
          {
            key: "status",
            label: "Status",
            type: "select",
            emptyLabel: "All statuses",
            options: [
              { value: "submitted", label: "Submitted" },
              { value: "in_progress", label: "In progress" },
              { value: "fulfilled", label: "Fulfilled" },
              { value: "rejected", label: "Rejected" },
            ],
          },
          {
            key: "kind",
            label: "Request type",
            type: "select",
            emptyLabel: "All types",
            options: [
              { value: "export", label: "Export" },
              { value: "correction", label: "Correction" },
              { value: "deletion", label: "Deletion" },
            ],
          },
        ]}
      />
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
        initialConnections={connections.map((row) => ({
          id: row.id,
          status: row.status,
          requesterName: row.requesterName,
          addresseeName: row.addresseeName,
          message: row.message,
        }))}
      />
    </RoleShell>
  )
}
