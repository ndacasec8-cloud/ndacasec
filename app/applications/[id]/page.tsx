import { notFound } from "next/navigation"
import { requirePageSession } from "@/server/auth/page-guards"
import { getApplicationForViewer } from "@/server/services/applications"
import { RecruitmentActions } from "@/ui/recruitment-actions"
import { RoleShell } from "@/ui/role-shell"
import { WithdrawApplication } from "@/ui/withdraw-application"

export default async function ApplicationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await requirePageSession()
  const { id } = await params
  let detail: Awaited<ReturnType<typeof getApplicationForViewer>>
  try {
    detail = await getApplicationForViewer(id, session.account)
  } catch {
    notFound()
  }
  const isApplicant = session.account.id === detail.application.applicantAccountId
  const canRecruit =
    session.account.role === "employer" ||
    ((session.account.role === "casec_admin" || session.account.role === "system_admin") && detail.listing.centreOwned)
  return (
    <RoleShell title={detail.listing.title}>
      <p>Status: {detail.application.status.replaceAll("_", " ")}</p>
      <p className="mt-2">Submitted {detail.application.submittedAt.toISOString()}</p>
      <h2 className="mt-6 text-xl font-semibold">Submitted profile snapshot</h2>
      <p className="mt-2">
        {(detail.application.snapshot as { profile?: { fullName?: string; department?: string } }).profile
          ?.fullName ?? "Applicant"}{" "}
        ·{" "}
        {(detail.application.snapshot as { profile?: { department?: string } }).profile?.department ??
          "Department not set"}
      </p>
      <h2 className="mt-6 text-xl font-semibold">History</h2>
      <ul className="mt-2 divide-y divide-gray-100 rounded border border-gray-200 bg-white">
        {detail.events.map((event) => (
          <li key={event.id} className="px-4 py-3 text-sm text-gray-700">
            {event.toStatus.replaceAll("_", " ")} · {event.createdAt.toISOString()}
          </li>
        ))}
      </ul>
      <h2 className="mt-6 text-xl font-semibold">Interviews</h2>
      <ul className="mt-2 divide-y divide-gray-100 rounded border border-gray-200 bg-white">
        {detail.interviews.map((interview) => (
          <li key={interview.id} className="px-4 py-3 text-sm text-gray-700">
            {interview.status} · {interview.scheduledAt.toISOString()} · {interview.mode} ·{" "}
            {interview.locationOrLink}
            <p>{interview.instructions}</p>
          </li>
        ))}
      </ul>
      {isApplicant &&
      detail.application.status !== "withdrawn" &&
      detail.application.status !== "selected" &&
      detail.application.status !== "rejected" ? (
        <WithdrawApplication applicationId={detail.application.id} />
      ) : null}
      {canRecruit ? (
        <RecruitmentActions
          applicationId={detail.application.id}
          status={detail.application.status}
        />
      ) : null}
      {!isApplicant && detail.application.internalNote ? (
        <p className="mt-4">Internal note: {detail.application.internalNote}</p>
      ) : null}
      {!isApplicant && detail.application.centreNote ? (
        <p className="mt-2">Centre note: {detail.application.centreNote}</p>
      ) : null}
    </RoleShell>
  )
}
