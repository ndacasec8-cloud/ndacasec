import { requirePagePermission } from "@/server/auth/page-guards"
import { listClinicQueue } from "@/server/services/clinic"
import { ClinicReviewQueue } from "@/ui/clinic-review-queue"
import { RoleShell } from "@/ui/role-shell"

export default async function CounsellorClinicPage() {
  const session = await requirePagePermission("clinic.review")
  const rows = await listClinicQueue(session.account)
  return (
    <RoleShell title="CV clinic queue">
      <ClinicReviewQueue
        initialRows={rows.map((row) => ({
          id: row.id,
          status: row.status,
          note: row.note,
          reviewComments: null,
          documentId: row.documentId,
          createdAt: row.createdAt.toISOString(),
        }))}
      />
    </RoleShell>
  )
}
