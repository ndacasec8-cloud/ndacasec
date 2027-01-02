import type { PortalSession } from "@/server/auth/session"
import { listAuditEntries } from "@/server/services/audit"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { AuditList } from "@/ui/audit-list"
import { SectionCard } from "@/ui/section-card"

export const RecordHistory = async ({
  session,
  record,
}: {
  session: PortalSession
  record: { type: string; id: string }
}) => {
  if (!session.permissions.includes("audit.read")) return null
  const { roleLabels } = await getLiveSchoolConfig()
  const history = await listAuditEntries({ record, permissions: session.permissions, roleLabels, pageSize: 10 })
  return (
    <SectionCard title="History">
      {history.rows.length === 0 ? (
        <p className="text-sm text-gray-700">No decisions or changes are recorded yet.</p>
      ) : (
        <AuditList entries={history.rows} roleLabels={roleLabels} />
      )}
    </SectionCard>
  )
}
