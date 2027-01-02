import { requirePagePermission } from "@/server/auth/page-guards"
import { listClinicQueue } from "@/server/services/clinic"
import { ClinicReviewQueue } from "@/ui/clinic-review-queue"
import { StudentAdminNav } from "@/ui/admin-section-nav"
import { PageIntro } from "@/ui/page-intro"
import { RoleShell } from "@/ui/role-shell"

export default async function CounsellorClinicPage() {
  const session = await requirePagePermission("clinic.review")
  const rows = await listClinicQueue(session.account)
  return (
    <RoleShell title="CV clinic queue">
      <StudentAdminNav current="/counsellor/clinic" />
      <PageIntro>Claim a CV, then accept it or ask for a revision. A comment is required and is sent to the student.</PageIntro>
      <ClinicReviewQueue
        initialRows={rows.map((row) => ({
          id: row.id,
          fullName: row.fullName,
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
