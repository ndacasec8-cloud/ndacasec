import Link from "next/link"
import { notFound } from "next/navigation"
import { Ban, CircleCheck, CircleOff, ShieldCheck } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import type { AccountStatus } from "@/server/auth/roles"
import { getAccountDetail } from "@/server/services/account-admin"
import { listAuditEntries } from "@/server/services/audit"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { AdminAvatarRemove } from "@/ui/admin-avatar-remove"
import { AlumniConvertForm } from "@/ui/alumni-convert-form"
import { Avatar } from "@/ui/avatar"
import { Alert } from "@/ui/alert"
import { AuditList } from "@/ui/audit-list"
import { DecisionActions, type DecisionAction } from "@/ui/decision-actions"
import { FactList } from "@/ui/fact-list"
import { formatDate } from "@/ui/format"
import { roleLabel } from "@/ui/labels"
import { BackLink } from "@/ui/page-intro"
import { buildHref } from "@/ui/query"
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
      label: "Suspend",
      icon: <Ban size={18} aria-hidden="true" />,
      tone: "danger",
      title: `Suspend ${person.name}?`,
      effect: "They are signed out now and cannot sign in until someone restores their access. Nothing is deleted.",
      confirmLabel: "Suspend",
      done: `${person.name} is suspended and has been signed out.`,
    }
  }
  if (status === "deactivated") {
    return {
      ...shared,
      label: "Deactivate",
      icon: <CircleOff size={18} aria-hidden="true" />,
      tone: "danger",
      title: `Deactivate ${person.name}?`,
      effect: "Use this when someone has left. They are signed out now and cannot sign in. Their records stay, and you can restore the account later.",
      confirmLabel: "Deactivate",
      done: `${person.name} is deactivated and has been signed out.`,
    }
  }
  return {
    ...shared,
    label: current === "deactivated" ? "Reactivate" : "Restore access",
    icon: <CircleCheck size={18} aria-hidden="true" />,
    tone: "primary",
    title: `Restore access for ${person.name}?`,
    effect: "They can sign in again with their existing password. The account goes back to the status it had before.",
    confirmLabel: "Restore access",
    done: `${person.name} can use the account again.`,
  }
}

export default async function AdminUserPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePagePermission("users.manage")
  const { id } = await params
  const detail = await getAccountDetail(id, session.account).catch((error: unknown) => {
    if (error instanceof Error && error.message === "Account not found") notFound()
    throw error
  })
  const { roleLabels } = await getLiveSchoolConfig()
  const { account, profile, organisation, verification } = detail
  const history = session.permissions.includes("audit.read")
    ? await listAuditEntries({
        about: { id: account.id, email: account.email },
        permissions: session.permissions,
        roleLabels,
        pageSize: 10,
      })
    : null

  const person = { id: account.id, name: account.fullName }
  const actions = detail.block
    ? []
    : detail.statuses.map((status) => statusAction(status, person, account.status))
  if (!detail.block && detail.roles.length > 0 && session.permissions.includes("roles.manage")) {
    actions.push({
      key: "role",
      label: "Change role",
      icon: <ShieldCheck size={18} aria-hidden="true" />,
      title: `Change the role of ${account.fullName}?`,
      effect: `Their role is now ${roleLabel(account.role, roleLabels)}. The new role decides which pages they can open, from their next click.`,
      confirmLabel: "Change role",
      endpoint: "/api/admin/roles",
      body: { accountId: account.id },
      choice: {
        name: "role",
        label: "New role",
        options: detail.roles.map((role) => ({ value: role, label: roleLabel(role, roleLabels) })),
      },
      reason: { required: true, hint: RECORDED },
      done: `The role of ${account.fullName} has changed.`,
    })
  }

  const facts = [
    { label: "Email", value: account.email },
    { label: "Email confirmed", value: detail.emailVerified ? "Yes" : "No" },
    { label: "Phone", value: account.phone ?? profile?.phone },
    { label: "Joined", value: formatDate(account.createdAt) },
    ...(organisation
      ? [{
          label: "Organisation",
          value: session.permissions.includes("employers.manage") ? (
            <Link href={`/admin/employers/${organisation.id}`} className="text-[var(--color-primary)] underline">{organisation.name}</Link>
          ) : organisation.name,
        }]
      : []),
    ...(account.role === "student" || account.role === "alumni"
      ? [
          { label: "Matric number", value: account.matricNumber ?? profile?.matricNumber },
          { label: "Faculty", value: profile?.faculty ?? account.faculty },
          { label: "Department", value: account.department ?? profile?.department },
          { label: "Programme", value: profile?.programme },
          { label: "Level", value: profile?.level ?? account.level },
          { label: "Academic status", value: profile?.academicStatus },
          { label: "Graduation year", value: account.graduationYear ?? profile?.graduationYear },
          { label: "Profile completed", value: `${profile?.completeness ?? 0}%` },
        ]
      : []),
  ]

  return (
    <RoleShell
      title={account.fullName}
      description="Account details, access, and role for this person."
    >
      <BackLink href="/admin/users">All users</BackLink>
      <div className="space-y-6">
        <SectionCard title="Account">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <Avatar
                accountId={account.id}
                name={account.fullName}
                size={64}
                ready={account.avatarStatus === "ready"}
                version={account.avatarUpdatedAt?.getTime() ?? null}
              />
              {account.avatarStatus === "ready" ? <AdminAvatarRemove accountId={account.id} name={account.fullName} /> : null}
            </div>
            <p className="flex flex-wrap items-center gap-2 text-sm text-[var(--color-foreground)]">
              <StatusBadge status={account.status} />
              {roleLabel(account.role, roleLabels)}
            </p>
            {detail.block ? <Alert>{detail.block}</Alert> : null}
            {account.status === "unverified" ? (
              <p className="type-help">This person still has to confirm their email address. They can do it by signing in and entering the code they receive.</p>
            ) : null}
            {verification && (account.status === "pending_verification" || account.status === "rejected") ? (
              <p className="type-help">
                To approve this person,{" "}
                <Link href={`/admin/verification/${verification.id}`} className="font-medium text-[var(--color-primary)] underline">
                  open their verification
                </Link>.
              </p>
            ) : null}
            <DecisionActions actions={actions} />
          </div>
        </SectionCard>
        <SectionCard title="Details">
          <FactList facts={facts} />
        </SectionCard>
        {(session.account.role === "casec_admin" || session.account.role === "system_admin") && account.role === "student" && account.status === "active" && !detail.block ? (
          <SectionCard title="Graduation">
            <AlumniConvertForm accountId={account.id} name={account.fullName} />
          </SectionCard>
        ) : null}
        {history ? (
          <SectionCard
            title="Recent activity"
            href={buildHref("/admin/audit", { person: account.email })}
            action="See all they did"
          >
            {history.rows.length === 0 ? (
              <p className="type-help">Nothing recorded yet.</p>
            ) : (
              <AuditList entries={history.rows} roleLabels={roleLabels} />
            )}
          </SectionCard>
        ) : null}
      </div>
    </RoleShell>
  )
}
