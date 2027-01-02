import Link from "next/link"
import { notFound } from "next/navigation"
import { CircleCheck, CircleX } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import { verificationDecisions, type VerificationDecision } from "@/server/review/transitions"
import { getLiveSchoolConfig, getPublishedDocument } from "@/server/services/overlay"
import { getVerificationForReview } from "@/server/services/verification"
import { Alert } from "@/ui/alert"
import { DecisionActions, type DecisionAction } from "@/ui/decision-actions"
import { DocumentLinks } from "@/ui/document-links"
import { FactList } from "@/ui/fact-list"
import { formatDate } from "@/ui/format"
import { roleLabel } from "@/ui/labels"
import { BackLink } from "@/ui/page-intro"
import { RecordHistory } from "@/ui/record-history"
import { RoleShell } from "@/ui/role-shell"
import { SectionCard } from "@/ui/section-card"
import { StatusBadge } from "@/ui/status-badge"

const decisionAction = (decision: VerificationDecision, id: string, name: string, graduating: boolean): DecisionAction => {
  const shared = { key: decision, endpoint: `/api/admin/verification/${id}`, body: { decision } }
  if (decision === "approved") {
    return {
      ...shared,
      label: "Approve",
      icon: <CircleCheck size={18} aria-hidden="true" />,
      tone: "primary",
      title: `Approve ${name}?`,
      effect: graduating
        ? "Their account becomes a graduate account and they can use the full portal. We tell them now."
        : "They can use the full portal. We tell them now.",
      confirmLabel: "Approve",
      done: `${name} is approved and has been told.`,
    }
  }
  return {
    ...shared,
    label: "Reject",
    icon: <CircleX size={18} aria-hidden="true" />,
    tone: "danger",
    title: `Reject ${name}?`,
    effect: "They can sign in but cannot apply for opportunities or use other protected services. You can approve them later if they show better proof.",
    confirmLabel: "Reject",
    reason: { required: true, hint: "The person sees this reason in their notifications and by email. Say what is missing and what they can do." },
    done: `${name} is rejected. They have been sent your reason.`,
  }
}

export default async function AdminVerificationCasePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePagePermission("users.manage")
  const { id } = await params
  const [detail, overlay, { roleLabels }] = await Promise.all([
    getVerificationForReview(id).catch((error: unknown) => {
      if (error instanceof Error && error.message === "Verification case not found") notFound()
      throw error
    }),
    getPublishedDocument(),
    getLiveSchoolConfig(),
  ])
  const { verification, account, profile, evidence, reviewable } = detail
  const graduating = account.role === "student" && verification.kind === "alumni"
  const actions = reviewable
    ? verificationDecisions(verification.status).map((decision) =>
        decisionAction(decision, verification.id, account.fullName, graduating),
      )
    : []

  return (
    <RoleShell
      title={account.fullName}
      description="Check this person against the school list, then approve or reject them."
    >
      <BackLink href="/admin/verification">All verifications</BackLink>
      <div className="space-y-6">
        <SectionCard title="Decision">
          <div className="space-y-4">
            <StatusBadge status={verification.status} />
            {verification.reason ? (
              <p className="break-words text-sm text-[var(--color-foreground)]">Reason given: {verification.reason}</p>
            ) : null}
            {reviewable ? null : (
              <Alert>
                This account has no access at the moment.{" "}
                <Link href={`/admin/users/${account.id}`} className="font-medium text-[var(--color-primary)] underline">Restore it from Users</Link>{" "}
                before you decide.
              </Alert>
            )}
            <DecisionActions actions={actions} />
          </div>
        </SectionCard>
        <div className="grid gap-6 lg:grid-cols-2">
          <SectionCard title="Who they say they are">
            <FactList
              facts={[
                { label: "Full name", value: account.fullName },
                { label: "Checked as", value: roleLabel(verification.kind, roleLabels) },
                { label: "Matric number", value: account.matricNumber ?? profile?.matricNumber },
                { label: "Faculty", value: profile?.faculty ?? account.faculty },
                { label: "Department", value: account.department ?? profile?.department },
                { label: "Programme", value: profile?.programme },
                { label: "Academic status", value: profile?.academicStatus },
                ...(verification.kind === "student"
                  ? [{ label: "Level", value: account.level }]
                  : [{ label: "Qualification", value: profile?.qualification }]),
                { label: "Graduation year", value: account.graduationYear ?? profile?.graduationYear },
                { label: "Email", value: account.email },
                { label: "Waiting since", value: formatDate(verification.createdAt) },
              ]}
            />
            <Link href={`/admin/users/${account.id}`} className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-[var(--color-primary)] underline">
              Open their account
            </Link>
          </SectionCard>
          <SectionCard title="Evidence">
            {evidence.length === 0 ? (
              <p className="type-help">This person has not uploaded anything yet.</p>
            ) : (
              <DocumentLinks files={evidence} labels={overlay.profile.labels} />
            )}
          </SectionCard>
        </div>
        <RecordHistory session={session} record={{ type: "verification_case", id: verification.id }} />
      </div>
    </RoleShell>
  )
}
