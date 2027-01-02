import Link from "next/link"
import { requirePagePermission } from "@/server/auth/page-guards"
import { listOwnClinicCases } from "@/server/services/clinic"
import { listOwnCvs } from "@/server/services/cvs"
import { ClinicSubmitForm } from "@/ui/clinic-submit-form"
import { formatDateTime } from "@/ui/format"
import { PendingVerification } from "@/ui/pending-verification"
import { RoleShell } from "@/ui/role-shell"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

export default async function CvClinicPage() {
  const session = await requirePagePermission("clinic.self")
  if (session.account.status === "pending_verification" || session.account.status === "rejected") {
    return (
      <RoleShell title="CV clinic" description="Clinic review opens after verification.">
        <PendingVerification />
      </RoleShell>
    )
  }
  const [rows, cvs] = await Promise.all([listOwnClinicCases(session.account), listOwnCvs(session.account)])
  return (
    <RoleShell title="CV clinic" description="Submit a generated or uploaded CV for review.">
      <ClinicSubmitForm cvs={cvs.map((cv) => ({ id: cv.id, title: cv.title }))} />
      <div className="mt-8">
        <Table headers={["Status", "Submitted", ""]}>
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-[var(--color-border)]">
              <td className="px-3 py-3">
                <StatusBadge status={row.status === "claimed" ? "claimed" : row.status} />
              </td>
              <td className="px-3 py-3">{formatDateTime(row.createdAt)}</td>
              <td className="px-3 py-3">
                <Link href={`/cv-clinic/${row.id}`} className="underline">
                  Open
                </Link>
              </td>
            </tr>
          ))}
        </Table>
      </div>
    </RoleShell>
  )
}
