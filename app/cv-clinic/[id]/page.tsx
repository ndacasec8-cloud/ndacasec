import { notFound } from "next/navigation"
import { requirePagePermission } from "@/server/auth/page-guards"
import { getClinicCase } from "@/server/services/clinic"
import { ClinicCaseView } from "@/ui/clinic-case-view"
import { PendingVerification } from "@/ui/pending-verification"
import { RoleShell } from "@/ui/role-shell"

export default async function CvClinicCasePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePagePermission("clinic.self")
  if (session.account.status === "pending_verification" || session.account.status === "rejected") {
    return (
      <RoleShell title="CV clinic">
        <PendingVerification />
      </RoleShell>
    )
  }
  const { id } = await params
  let detail: Awaited<ReturnType<typeof getClinicCase>>
  try {
    detail = await getClinicCase(session.account, id)
  } catch {
    notFound()
  }
  return (
    <RoleShell title="CV clinic case" description="Reviewer comments and resubmission.">
      <ClinicCaseView
        caseId={detail.clinicCase.id}
        status={detail.clinicCase.status}
        note={detail.clinicCase.note}
        events={detail.events.map((event) => ({
          id: event.id,
          action: event.action,
          comment: event.comment,
          createdAt: event.createdAt.toISOString(),
        }))}
      />
    </RoleShell>
  )
}
