import { notFound } from "next/navigation"
import { requirePagePermission } from "@/server/auth/page-guards"
import { getSiwesForViewer } from "@/server/services/siwes"
import { StudentAdminNav } from "@/ui/admin-section-nav"
import { DocumentLinks } from "@/ui/document-links"
import { FactList } from "@/ui/fact-list"
import { formatDate, formatDateTime } from "@/ui/format"
import { BackLink } from "@/ui/page-intro"
import { RoleShell } from "@/ui/role-shell"
import { SectionCard } from "@/ui/section-card"
import { SiwesStaffActions } from "@/ui/siwes-forms"
import { StatusBadge } from "@/ui/status-badge"

export default async function AdminSiwesRecordPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePagePermission("admin.access")
  const { id } = await params
  let detail: Awaited<ReturnType<typeof getSiwesForViewer>>
  try {
    detail = await getSiwesForViewer(id, session.account)
  } catch {
    notFound()
  }
  const placement = detail.placement

  return (
    <RoleShell title={detail.student.fullName}>
      <StudentAdminNav current="/admin/siwes" />
      <BackLink href="/admin/siwes">Industrial training queue</BackLink>
      <div className="space-y-6">
        <SectionCard title="Placement">
          <div className="mb-4">
            <StatusBadge status={placement.status} />
          </div>
          <FactList
            facts={[
              { label: "Student", value: detail.student.fullName },
              { label: "Email", value: detail.student.email },
              { label: "Department", value: detail.student.department },
              { label: "Organisation", value: placement.organisationName },
              { label: "Supervisor", value: placement.supervisorName },
              { label: "Session", value: placement.sessionLabel },
              { label: "Starts", value: placement.startsOn ? formatDate(new Date(placement.startsOn)) : null },
              { label: "Ends", value: placement.endsOn ? formatDate(new Date(placement.endsOn)) : null },
              { label: "Remarks", value: placement.remarks },
            ]}
          />
        </SectionCard>
        <SectionCard title="Files">
          {detail.files.length === 0 ? (
            <p className="text-sm text-gray-700">No placement files uploaded yet.</p>
          ) : (
            <DocumentLinks
              files={detail.files}
              labels={{
                request: "Request form",
                placement: "Placement document",
                report: "Final report",
                evaluation: "Evaluation file",
              }}
            />
          )}
        </SectionCard>
        <SectionCard title="Logbook">
          {detail.logs.length === 0 ? (
            <p className="text-sm text-gray-700">No logbook entries yet.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {detail.logs.map((entry) => (
                <li key={entry.id} className="py-3 text-sm text-gray-800">
                  <p className="font-medium">{formatDate(new Date(entry.entryDate))}</p>
                  <p className="mt-1 whitespace-pre-line">{entry.activity}</p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
        <SectionCard title="Mid-point">
          {detail.midpoint ? (
            <FactList
              facts={[
                { label: "Student comment", value: detail.midpoint.studentComment },
                { label: "Reviewer comment", value: detail.midpoint.reviewerComment },
                { label: "Student submitted", value: detail.midpoint.studentDone ? "Yes" : "No" },
                { label: "Reviewer recorded", value: detail.midpoint.reviewerDone ? "Yes" : "No" },
              ]}
            />
          ) : (
            <p className="text-sm text-gray-700">The mid-point check has not been recorded.</p>
          )}
        </SectionCard>
        <SectionCard title="Evaluation">
          {detail.evaluation ? (
            <FactList
              facts={[
                { label: "Score", value: detail.evaluation.score == null ? "Not scored" : String(detail.evaluation.score) },
                { label: "Comments", value: detail.evaluation.comments },
                { label: "Recorded", value: formatDateTime(detail.evaluation.createdAt) },
              ]}
            />
          ) : (
            <p className="text-sm text-gray-700">No evaluation has been recorded.</p>
          )}
        </SectionCard>
        <SectionCard title="Actions">
          <SiwesStaffActions placementId={placement.id} status={placement.status} />
        </SectionCard>
      </div>
    </RoleShell>
  )
}
