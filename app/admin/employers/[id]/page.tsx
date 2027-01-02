import { notFound } from "next/navigation"
import { Ban, CircleCheck, CircleOff, CircleX } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import { employerDecisions, type EmployerDecision } from "@/server/review/transitions"
import { getEmployerForReview } from "@/server/services/employers"
import { getPublishedDocument } from "@/server/services/overlay"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { DecisionActions, type DecisionAction } from "@/ui/decision-actions"
import { documentLabel, DocumentLinks } from "@/ui/document-links"
import { FactList } from "@/ui/fact-list"
import { formatDate } from "@/ui/format"
import { BackLink } from "@/ui/page-intro"
import { PersonCell } from "@/ui/person-cell"
import { RecordHistory } from "@/ui/record-history"
import { buildHref } from "@/ui/query"
import { EmployerAdminNav } from "@/ui/admin-section-nav"
import { RoleShell } from "@/ui/role-shell"
import { SectionCard } from "@/ui/section-card"
import { StatusBadge } from "@/ui/status-badge"

const SENT = { required: true, hint: "The employer sees this reason in their notifications and by email. Say what is wrong and what they can do." }

const decisionAction = (decision: EmployerDecision, id: string, name: string, current: string): DecisionAction => {
  const shared = { key: decision, endpoint: `/api/admin/employers/${id}`, body: { decision } }
  if (decision === "approved") {
    const restoring = current !== "pending_review"
    return {
      ...shared,
      label: restoring ? "Reactivate" : "Approve",
      icon: <CircleCheck size={18} aria-hidden="true" />,
      tone: "primary",
      title: `Approve ${name}?`,
      effect: "They can publish opportunities and see the people who apply. We tell them now.",
      confirmLabel: restoring ? "Reactivate" : "Approve",
      done: restoring ? `${name} is active again and has been told.` : `${name} is approved and has been told.`,
    }
  }
  if (decision === "rejected") {
    return {
      ...shared,
      label: "Reject",
      icon: <CircleX size={18} aria-hidden="true" />,
      tone: "danger",
      title: `Reject ${name}?`,
      effect: "They cannot publish opportunities. They can correct their details and send them again.",
      confirmLabel: "Reject",
      reason: SENT,
      done: `${name} is rejected. They have been sent your reason.`,
    }
  }
  if (decision === "suspended") {
    return {
      ...shared,
      label: "Suspend",
      icon: <Ban size={18} aria-hidden="true" />,
      tone: "danger",
      title: `Suspend ${name}?`,
      effect: "They cannot publish opportunities or see applicants until you approve them again. Opportunities already published stay on the site until you pause them.",
      confirmLabel: "Suspend",
      reason: SENT,
      done: `${name} is suspended. They have been sent your reason.`,
    }
  }
  return {
    ...shared,
    label: "Deactivate",
    icon: <CircleOff size={18} aria-hidden="true" />,
    tone: "danger",
    title: `Deactivate ${name}?`,
    effect: "Use this when the organisation no longer works with the centre. They cannot publish opportunities or see applicants. Opportunities already published stay on the site until you pause them.",
    confirmLabel: "Deactivate",
    reason: SENT,
    done: `${name} is deactivated. They have been sent your reason.`,
  }
}

const websiteHref = (website: string | null) =>
  website && /^https?:\/\//i.test(website) ? website : null

export default async function AdminEmployerPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePagePermission("employers.manage")
  const { id } = await params
  const [detail, overlay] = await Promise.all([
    getEmployerForReview(id).catch((error: unknown) => {
      if (error instanceof Error && error.message === "Organisation not found") notFound()
      throw error
    }),
    getPublishedDocument(),
  ])
  const { organisation, documents, missingDocuments, members, listings, applications } = detail
  const { labels } = overlay.profile
  const website = websiteHref(organisation.website)
  const actions = employerDecisions(organisation.status).map((decision) =>
    decisionAction(decision, organisation.id, organisation.name, organisation.status),
  )

  return (
    <RoleShell
      title={organisation.name}
      description="Organisation details, verification documents, and the people who sign in for this employer."
      actions={
        <>
          <Button href={`/admin/employers/${organisation.id}`} variant="secondary">View profile</Button>
          {organisation.officialEmail ? <Button href={`mailto:${organisation.officialEmail}`} variant="secondary">Contact</Button> : null}
        </>
      }
    >
      <EmployerAdminNav current="/admin/employers" />
      <BackLink href="/admin/employers">All employers</BackLink>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-4">
        <PersonCell name={organisation.name} detail={organisation.officialEmail} badge={{ status: organisation.status }} />
        <DecisionActions actions={actions} />
      </div>
      <div className="space-y-6">
        <SectionCard title="Decision">
          <div className="space-y-4">
            {organisation.status === "incomplete" ? (
              <p className="type-help">This employer has not sent their details for review yet, so there is nothing to decide.</p>
            ) : null}
            {organisation.status === "rejected" ? (
              <p className="type-help">You can decide again after the employer corrects their details and sends them for review.</p>
            ) : null}
            {organisation.status === "pending_review" && missingDocuments.length > 0 ? (
              <Alert>Not uploaded yet: {missingDocuments.map((kind) => documentLabel(kind, labels)).join(", ")}.</Alert>
            ) : null}
          </div>
        </SectionCard>
        <div className="grid gap-6 lg:grid-cols-2">
          <SectionCard title="Organisation">
            <FactList
              facts={[
                { label: "CAC number", value: organisation.cacNumber },
                { label: "Industry", value: organisation.industry },
                { label: "Contact person", value: organisation.contactPerson },
                { label: "Phone", value: organisation.phone },
                { label: "Email", value: organisation.officialEmail },
                { label: "Hiring contact", value: organisation.hiringContact },
                { label: "Address", value: organisation.address },
                {
                  label: "Website",
                  value: website ? (
                    <a href={website} target="_blank" rel="noopener noreferrer" className="text-[var(--color-primary)] underline">{organisation.website}</a>
                  ) : organisation.website,
                },
                { label: "Registered", value: formatDate(organisation.createdAt) },
                { label: "Opportunities", value: String(listings) },
                { label: "Applications received", value: String(applications) },
                { label: "About", value: organisation.description },
              ]}
            />
          </SectionCard>
          <SectionCard title="Documents">
            {documents.length === 0 ? (
              <p className="type-help">No documents have been uploaded.</p>
            ) : (
              <DocumentLinks files={documents} labels={labels} />
            )}
          </SectionCard>
        </div>
        <SectionCard title="People who sign in for this employer">
          {members.length === 0 ? (
            <p className="type-help">Nobody is linked to this employer.</p>
          ) : (
            <ul className="divide-y divide-[var(--color-border)]">
              {members.map((member) => (
                <li key={member.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <PersonCell
                    href={session.permissions.includes("users.manage") ? `/admin/users/${member.id}` : undefined}
                    name={member.fullName}
                    detail={member.email}
                  />
                  <StatusBadge status={member.status} />
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
        {listings > 0 && session.permissions.includes("opportunities.manage") ? (
          <Button href={buildHref("/admin/opportunities", { query: organisation.name })} variant="secondary">
            See opportunities from {organisation.name}
          </Button>
        ) : null}
        <RecordHistory session={session} record={{ type: "organisation", id: organisation.id }} />
      </div>
    </RoleShell>
  )
}
