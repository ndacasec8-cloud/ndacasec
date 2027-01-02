import Link from "next/link"
import { notFound } from "next/navigation"
import { Ban, CircleCheck } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import type { AccountStatus } from "@/server/auth/roles"
import { getAccountById } from "@/server/services/accounts"
import { getAccountDetail } from "@/server/services/account-admin"
import { listApplicationsForAccount } from "@/server/services/applications"
import { listBookingsForAccount } from "@/server/services/counselling"
import { getPublishedDocument } from "@/server/services/overlay"
import { getProfileForAccount } from "@/server/services/profiles"
import { searchSiwes } from "@/server/services/siwes"
import { StudentAdminNav } from "@/ui/admin-section-nav"
import { AlumniConvertForm } from "@/ui/alumni-convert-form"
import { Button } from "@/ui/button"
import { DecisionActions, type DecisionAction } from "@/ui/decision-actions"
import { DocumentLinks } from "@/ui/document-links"
import { FactList } from "@/ui/fact-list"
import { formatDate } from "@/ui/format"
import { roleLabel } from "@/ui/labels"
import { BackLink } from "@/ui/page-intro"
import { PersonCell } from "@/ui/person-cell"
import { RoleShell } from "@/ui/role-shell"
import { SectionCard } from "@/ui/section-card"
import { StatusBadge } from "@/ui/status-badge"

const RECORDED = "Saved in the audit trail. The person is not told this reason."

const statusAction = (status: AccountStatus, person: { id: string; name: string }, current: string): DecisionAction => {
  const shared = {
    key: status,
    endpoint: `/api/admin/users/${person.id}/status`,
    body: { status },
    reason: { required: true, hint: RECORDED },
  }
  if (status === "suspended") {
    return {
      ...shared,
      label: "Suspend access",
      icon: <Ban size={16} aria-hidden="true" />,
      tone: "danger",
      title: `Suspend ${person.name}?`,
      effect: "They are signed out now and cannot sign in until someone restores their access. Nothing is deleted.",
      confirmLabel: "Suspend access",
      done: `${person.name} is suspended and has been signed out.`,
    }
  }
  return {
    ...shared,
    label: current === "deactivated" ? "Reactivate" : "Restore access",
    icon: <CircleCheck size={16} aria-hidden="true" />,
    tone: "primary",
    title: `Restore access for ${person.name}?`,
    effect: "They can sign in again with their existing password.",
    confirmLabel: "Restore access",
    done: `${person.name} can use the account again.`,
  }
}

export default async function AdminStudentPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePagePermission("users.manage")
  const { id } = await params
  const account = await getAccountById(id)
  if (!account || (account.role !== "student" && account.role !== "alumni")) notFound()
  const profile = await getProfileForAccount(account.id, session.account).catch(() => null)
  if (!profile) notFound()
  const [overlay, applications, bookings, placements, detail] = await Promise.all([
    getPublishedDocument(),
    listApplicationsForAccount(session.account, account.id).catch(() => []),
    listBookingsForAccount(session.account, account.id).catch(() => []),
    account.role === "student"
      ? searchSiwes({ actor: session.account, studentAccountId: account.id }).catch(() => [])
      : Promise.resolve([]),
    getAccountDetail(account.id, session.account).catch(() => null),
  ])
  const files = profile.documents.map((file) => ({
    documentId: file.id,
    kind: file.kind,
    filename: file.filename,
  }))
  const actions =
    detail && !detail.block
      ? detail.statuses
          .filter((status) => status === "suspended" || status === "active")
          .map((status) => statusAction(status, { id: account.id, name: account.fullName }, account.status))
      : []

  return (
    <RoleShell
      title={account.fullName}
      description="Profile, documents, applications, and the services already recorded for this person."
      actions={
        <>
          <Button href={`/admin/students/${account.id}`} variant="secondary">View profile</Button>
          <Button href={`/admin/users/${account.id}`}>Edit record</Button>
          <Button href={`mailto:${account.email}`} variant="secondary">Contact</Button>
        </>
      }
    >
      <StudentAdminNav current="/admin/students" />
      <BackLink href="/admin/students">All students and graduates</BackLink>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-4">
        <PersonCell
          name={account.fullName}
          detail={`${roleLabel(account.role, overlay.campus.roleLabels)} · ${account.email}`}
          badge={{ status: account.status }}
        />
        {actions.length > 0 ? <DecisionActions actions={actions} /> : null}
      </div>
      <div className="space-y-6">
        <SectionCard title="Profile">
          <FactList
            facts={[
              { label: "Email", value: account.email },
              { label: "Faculty", value: profile.faculty },
              { label: "Department", value: profile.department },
              { label: "Programme", value: profile.programme },
              { label: "Level", value: profile.level },
              { label: "Academic status", value: profile.academicStatus },
              { label: "Graduation year", value: profile.graduationYear },
              { label: "Matric number", value: profile.matricNumber },
              { label: "Phone", value: profile.phone },
              { label: "Profile complete", value: `${profile.completeness}%` },
              { label: "Still missing", value: profile.missing.length ? profile.missing.join(", ") : "Nothing" },
            ]}
          />
        </SectionCard>
        <SectionCard title="Documents">
          {files.length === 0 ? (
            <p className="type-help">No profile documents have been uploaded.</p>
          ) : (
            <DocumentLinks files={files} labels={overlay.profile.labels} />
          )}
        </SectionCard>
        <SectionCard title="Applications">
          {applications.length === 0 ? (
            <p className="type-help">This person has not applied for an opportunity.</p>
          ) : (
            <ul className="divide-y divide-[var(--color-border)]">
              {applications.map((application) => (
                <li key={application.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <Link href={`/admin/applications/${application.id}`} className="ui-button ui-button-secondary">
                    {application.title}
                  </Link>
                  <span className="flex items-center gap-3">
                    <StatusBadge status={application.status} />
                    <span className="type-help">{formatDate(application.submittedAt)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
        <div className="grid gap-6 lg:grid-cols-2">
          <SectionCard title="Counselling">
            {bookings.length === 0 ? (
              <p className="type-help">No counselling bookings.</p>
            ) : (
              <ul className="divide-y divide-[var(--color-border)]">
                {bookings.map((booking) => (
                  <li key={booking.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <span className="type-value">{booking.purpose}</span>
                    <span className="flex items-center gap-3">
                      <StatusBadge status={booking.status} />
                      <span className="type-help">{booking.startsAt ? formatDate(booking.startsAt) : "Time to be confirmed"}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
          <SectionCard title="Industrial training">
            {placements.length === 0 ? (
              <p className="type-help">No industrial training record.</p>
            ) : (
              <ul className="divide-y divide-[var(--color-border)]">
                {placements.map((placement) => (
                  <li key={placement.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <span className="type-value">{placement.organisationName || "Placement not named yet"}</span>
                    <StatusBadge status={placement.status} />
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>
        {account.role === "student" && account.status === "active" ? (
          <SectionCard title="Graduation">
            <AlumniConvertForm accountId={account.id} name={account.fullName} />
          </SectionCard>
        ) : null}
      </div>
    </RoleShell>
  )
}
