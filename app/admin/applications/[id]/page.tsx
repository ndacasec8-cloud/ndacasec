import Link from "next/link"
import { notFound } from "next/navigation"
import { requirePagePermission } from "@/server/auth/page-guards"
import {
  getApplicationForViewer,
  listApplicationDocuments,
  type ApplicationSnapshot,
} from "@/server/services/applications"
import { getPublishedDocument } from "@/server/services/overlay"
import { getSetting } from "@/server/services/settings"
import { AdminApplicationActions } from "@/ui/admin-application-actions"
import { DocumentLinks } from "@/ui/document-links"
import { FactList } from "@/ui/fact-list"
import { formatDateTime } from "@/ui/format"
import { applicationStatusLabel } from "@/ui/labels"
import { BackLink } from "@/ui/page-intro"
import { RecruitmentActions } from "@/ui/recruitment-actions"
import { RoleShell } from "@/ui/role-shell"
import { SectionCard } from "@/ui/section-card"
import { StatusBadge } from "@/ui/status-badge"

export default async function AdminApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePagePermission("applications.oversee")
  const { id } = await params
  let detail: Awaited<ReturnType<typeof getApplicationForViewer>>
  try {
    detail = await getApplicationForViewer(id, session.account)
  } catch {
    notFound()
  }
  const snapshot = detail.application.snapshot as ApplicationSnapshot
  const answerDocumentIds = detail.answers.flatMap((answer) => (answer.documentId ? [answer.documentId] : []))
  const [files, overlay, statusLabels] = await Promise.all([
    listApplicationDocuments([...new Set([...(snapshot.documentIds ?? []), ...answerDocumentIds])]),
    getPublishedDocument(),
    getSetting("applicationStatusLabels"),
  ])
  const labels =
    statusLabels && typeof statusLabels === "object" && !Array.isArray(statusLabels)
      ? (statusLabels as Record<string, string>)
      : {}
  const canRecruit = detail.listing.centreOwned
  const profile = snapshot.profile

  return (
    <RoleShell
      title={profile?.fullName ?? "Application"}
      description="Application answers, documents, interviews, and centre notes."
    >
      <BackLink href="/admin/applications">All applications</BackLink>
      <div className="space-y-6">
        <SectionCard title="Application">
          <div className="mb-4">
            <StatusBadge status={detail.application.status} label={applicationStatusLabel(detail.application.status, labels)} />
          </div>
          <FactList
            facts={[
              { label: "Applicant", value: profile?.fullName ?? "Applicant" },
              { label: "Faculty", value: profile?.faculty },
              { label: "Department", value: profile?.department },
              { label: "Programme", value: profile?.programme },
              { label: "Level", value: profile?.level },
              { label: "Graduation year", value: profile?.graduationYear },
              { label: "Academic status", value: profile?.academicStatus },
              { label: "Opportunity", value: <Link href={`/admin/opportunities/${detail.listing.id}`} className="text-[var(--color-primary)] underline">{detail.listing.title}</Link> },
              { label: "Submitted", value: formatDateTime(detail.application.submittedAt) },
              { label: "Listing", value: detail.listing.centreOwned ? "Centre opportunity" : "Employer opportunity" },
            ]}
          />
        </SectionCard>
        <SectionCard title="Answers">
          {detail.answers.length === 0 ? (
            <p className="type-help">This opportunity did not ask extra questions.</p>
          ) : (
            <ul className="space-y-3">
              {detail.answers.map((answer) => (
                <li key={answer.id}>
                  <p className="text-sm font-semibold text-[var(--color-heading)]">{answer.prompt}</p>
                  <p className="mt-1 whitespace-pre-line text-sm text-[var(--color-foreground)]">{answer.answerText || (answer.documentId ? "File attached" : "No answer")}</p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
        <SectionCard title="Documents">
          {files.length === 0 ? (
            <p className="type-help">No files were submitted with this application.</p>
          ) : (
            <DocumentLinks files={files} labels={overlay.profile.labels} />
          )}
        </SectionCard>
        <SectionCard title="Interviews">
          {detail.interviews.length === 0 ? (
            <p className="type-help">No interview has been scheduled.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {detail.interviews.map((interview) => (
                <li key={interview.id} className="py-3 text-sm text-[var(--color-foreground)]">
                  {interview.status} · {formatDateTime(interview.scheduledAt)} · {interview.mode} · {interview.locationOrLink}
                  {interview.instructions ? <p className="mt-1">{interview.instructions}</p> : null}
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
        <SectionCard title="History">
          <ul className="divide-y divide-gray-100">
            {detail.events.map((event) => (
              <li key={event.id} className="py-3 text-sm text-[var(--color-foreground)]">
                {applicationStatusLabel(event.toStatus, labels)} · {formatDateTime(event.createdAt)}
                {event.note ? <p className="mt-1 text-gray-600">{event.note}</p> : null}
              </li>
            ))}
          </ul>
        </SectionCard>
        <SectionCard title="Centre oversight">
          <AdminApplicationActions
            applicationId={detail.application.id}
            opportunityId={detail.listing.id}
            centreNote={detail.application.centreNote}
          />
        </SectionCard>
        {canRecruit ? (
          <SectionCard title="Recruitment">
            <RecruitmentActions
              applicationId={detail.application.id}
              status={detail.application.status}
              interviews={detail.interviews.map((interview) => ({
                id: interview.id,
                status: interview.status,
                scheduledAt: interview.scheduledAt.toISOString(),
                locationOrLink: interview.locationOrLink,
                instructions: interview.instructions,
              }))}
            />
          </SectionCard>
        ) : (
          <p className="type-help">
            The employer runs recruitment for this listing. The centre can pause the listing and record a note.
          </p>
        )}
        {detail.application.internalNote ? (
          <SectionCard title="Employer note">
            <p className="whitespace-pre-line text-sm text-[var(--color-foreground)]">{detail.application.internalNote}</p>
          </SectionCard>
        ) : null}
      </div>
    </RoleShell>
  )
}
