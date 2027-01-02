import Link from "next/link"
import { notFound } from "next/navigation"
import { CircleCheck, CircleX, EyeOff, Pause } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import { opportunityDecisions, type OpportunityDecision } from "@/server/review/transitions"
import { listDeadlineExceptions } from "@/server/services/applications"
import { getOpportunityForReview, listActiveOpportunityCategories } from "@/server/services/opportunities"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { getSetting } from "@/server/services/settings"
import { CentreListingForm } from "@/ui/centre-listing-form"
import { DeadlineExceptionForm } from "@/ui/deadline-exception-form"
import { Alert } from "@/ui/alert"
import { DecisionActions, type DecisionAction } from "@/ui/decision-actions"
import { FactList } from "@/ui/fact-list"
import { formatDate, formatDateTime } from "@/ui/format"
import { listingStatusLabel } from "@/ui/labels"
import { BackLink } from "@/ui/page-intro"
import { RecordHistory } from "@/ui/record-history"
import { RoleShell } from "@/ui/role-shell"
import { SectionCard } from "@/ui/section-card"
import { StatusBadge } from "@/ui/status-badge"

const decisionAction = (decision: OpportunityDecision, id: string, current: string, hasEmployer: boolean): DecisionAction => {
  const shared = { key: decision, endpoint: `/api/admin/opportunities/${id}`, body: { decision } }
  const optional = {
    required: false,
    hint: hasEmployer ? "If you type one, the employer sees it in their notifications and by email." : "Saved in the audit trail.",
  }
  const told = hasEmployer ? " The employer has been told." : ""
  if (decision === "approved") {
    const resuming = current === "paused"
    return {
      ...shared,
      label: resuming ? "Put back on the site" : "Approve",
      icon: <CircleCheck size={18} aria-hidden="true" />,
      tone: "primary",
      title: resuming ? "Put this opportunity back on the site?" : "Approve this opportunity?",
      effect: "It is published now, and people can apply until the deadline.",
      confirmLabel: resuming ? "Put back" : "Approve",
      done: `The opportunity is published.${told}`,
    }
  }
  if (decision === "rejected") {
    return {
      ...shared,
      label: "Reject",
      icon: <CircleX size={18} aria-hidden="true" />,
      tone: "danger",
      title: "Reject this opportunity?",
      effect: "It is not published.",
      confirmLabel: "Reject",
      reason: { required: true, hint: "The employer sees this reason in their notifications and by email. Say what is wrong." },
      done: "The opportunity is rejected. The employer has been sent your reason.",
    }
  }
  if (decision === "paused") {
    return {
      ...shared,
      label: "Pause",
      icon: <Pause size={18} aria-hidden="true" />,
      title: "Pause this opportunity?",
      effect: "It comes off the site and nobody new can apply. You can put it back later. Applications already sent are kept.",
      confirmLabel: "Pause",
      reason: optional,
      done: `The opportunity is paused.${told}`,
    }
  }
  return {
    ...shared,
    label: "Unpublish",
    icon: <EyeOff size={18} aria-hidden="true" />,
    tone: "danger",
    title: "Unpublish this opportunity for good?",
    effect: "It comes off the site and cannot be put back. Applications already sent are kept. Choose Pause if you may want it back.",
    confirmLabel: "Unpublish",
    reason: optional,
    done: `The opportunity is unpublished.${told}`,
  }
}

export default async function AdminOpportunityPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePagePermission("opportunities.manage")
  const { id } = await params
  const [detail, school, exceptionsOn, exceptions, categories] = await Promise.all([
    getOpportunityForReview(id).catch((error: unknown) => {
      if (error instanceof Error && error.message === "Opportunity not found") notFound()
      throw error
    }),
    getLiveSchoolConfig(),
    getSetting("deadlineExceptionEnabled"),
    listDeadlineExceptions(id),
    listActiveOpportunityCategories(),
  ])
  const { listing, organisation, questions } = detail
  const eligibility = (listing.eligibility ?? {}) as {
    faculties?: string[]
    departments?: string[]
    levels?: string[]
    minCgpa?: number
    graduationYear?: number
  }
  const eligibilityText = [
    eligibility.faculties?.length ? `Faculties: ${eligibility.faculties.join(", ")}` : "",
    eligibility.departments?.length ? `Departments: ${eligibility.departments.join(", ")}` : "",
    eligibility.levels?.length ? `Levels: ${eligibility.levels.join(", ")}` : "",
    eligibility.minCgpa != null ? `Minimum CGPA: ${eligibility.minCgpa}` : "",
    eligibility.graduationYear != null ? `Graduation year: ${eligibility.graduationYear}` : "",
  ].filter(Boolean).join(". ") || "Open to every eligible applicant"
  const passed = listing.deadline.getTime() <= new Date().getTime()
  const actions = opportunityDecisions(listing.status)
    .filter((decision) => !(decision === "approved" && passed))
    .map((decision) => decisionAction(decision, listing.id, listing.status, organisation !== null))
  const employer = organisation && session.permissions.includes("employers.manage") ? (
    <Link href={`/admin/employers/${organisation.id}`} className="text-[var(--color-primary)] underline">{organisation.name}</Link>
  ) : organisation?.name ?? school.shortName

  return (
    <RoleShell
      title={listing.title}
      description="Listing details, applicants, and centre actions for this opportunity."
    >
      <BackLink href="/admin/opportunities">All opportunities</BackLink>
      <div className="space-y-6">
        <SectionCard title="Decision">
          <div className="space-y-4">
            <StatusBadge status={listing.status} label={listingStatusLabel(listing.status)} />
            {listing.rejectionReason ? (
              <p className="break-words text-sm text-[var(--color-foreground)]">Reason given: {listing.rejectionReason}</p>
            ) : null}
            {passed && (listing.status === "pending_review" || listing.status === "paused") ? (
              <Alert>The deadline has passed, so this opportunity cannot be published.</Alert>
            ) : null}
            {organisation && organisation.status !== "approved" ? (
              <Alert>{organisation.name} is not an approved employer at the moment.</Alert>
            ) : null}
            <DecisionActions actions={actions} />
          </div>
        </SectionCard>
        <SectionCard title="Summary">
          <FactList
            facts={[
              { label: "Employer", value: employer },
              { label: "Type", value: detail.category ?? listing.categorySlug },
              { label: "Location", value: listing.location },
              { label: "Pay", value: listing.salaryText },
              { label: "Deadline", value: formatDateTime(listing.deadline) },
              {
                label: "Applications",
                value: (
                  <Link href={`/admin/applications?opportunityId=${listing.id}`} className="text-[var(--color-primary)] underline">
                    {detail.applications} {detail.applications === 1 ? "application" : "applications"}
                  </Link>
                ),
              },
              { label: "Who can apply", value: eligibilityText },
              {
                label: "Trainee season",
                value: detail.season ? (
                  <Link href={`/admin/seasons/${detail.season.id}`} className="text-[var(--color-primary)] underline">{detail.season.name}</Link>
                ) : "Not attached to a season",
              },
              { label: "Added by", value: detail.createdBy },
              { label: "Added on", value: formatDate(listing.createdAt) },
            ]}
          />
        </SectionCard>
        <SectionCard title="Edit listing">
          {categories.length === 0 ? (
            <p className="type-help">Add an opportunity type under Categories before you edit this listing.</p>
          ) : (
            <CentreListingForm
              categories={categories.map((category) => ({ slug: category.slug, name: category.name }))}
              faculties={school.faculties}
              initial={{
                id: listing.id,
                categorySlug: listing.categorySlug,
                title: listing.title,
                description: listing.description,
                requirements: listing.requirements,
                qualifications: listing.qualifications,
                location: listing.location,
                applicationInstructions: listing.applicationInstructions,
                salaryText: listing.salaryText,
                deadline: listing.deadline.toISOString(),
                eligibility: (listing.eligibility ?? {}) as Record<string, unknown>,
                questions: questions.map((question) => ({
                  prompt: question.prompt,
                  questionType: question.questionType,
                  options: Array.isArray(question.options) ? (question.options as string[]) : [],
                  required: question.required,
                })),
              }}
            />
          )}
        </SectionCard>
        <SectionCard title="What applicants read">
          <div className="space-y-5">
            {[
              ["Description", listing.description],
              ["Requirements", listing.requirements],
              ["Qualifications", listing.qualifications],
              ["How to apply", listing.applicationInstructions],
            ].map(([label, text]) => (
              <div key={label}>
                <h3 className="text-sm font-semibold text-[var(--color-heading)]">{label}</h3>
                <p className="mt-1 max-w-3xl whitespace-pre-line break-words text-sm text-[var(--color-foreground)]">{text}</p>
              </div>
            ))}
            {questions.length > 0 ? (
              <div>
                <h3 className="text-sm font-semibold text-[var(--color-heading)]">Questions for applicants</h3>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-[var(--color-foreground)]">
                  {questions.map((question) => (
                    <li key={question.id}>
                      {question.prompt}{question.required ? " (required)" : ""}
                      {` · ${question.questionType.replaceAll("_", " ")}`}
                      {Array.isArray(question.options) && question.options.length > 0
                        ? ` · ${(question.options as string[]).join(", ")}`
                        : ""}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </SectionCard>
        {session.permissions.includes("applications.oversee") ? (
          <SectionCard title="Late applications">
            {exceptions.length > 0 ? (
              <ul className="mb-4 divide-y divide-gray-100">
                {exceptions.map((exception) => (
                  <li key={exception.id} className="py-3 text-sm text-[var(--color-foreground)]">
                    <p className="font-medium">
                      {exception.applicantName
                        ? `${exception.applicantName} (${exception.applicantEmail})`
                        : "Everyone who can apply"}
                    </p>
                    <p>Until {formatDateTime(exception.expiresAt)}</p>
                    <p className="text-gray-600">{exception.reason}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mb-4 type-help">No late-application exception has been granted.</p>
            )}
            {exceptionsOn ? (
              <DeadlineExceptionForm opportunityId={listing.id} />
            ) : (
              <p className="type-help">Deadline exceptions are turned off in the portal settings.</p>
            )}
          </SectionCard>
        ) : null}
        <RecordHistory session={session} record={{ type: "opportunity", id: listing.id }} />
      </div>
    </RoleShell>
  )
}
