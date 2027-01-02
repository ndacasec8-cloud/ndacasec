import { invitableRoles } from "@/server/auth/account-policy"
import { requirePagePermission } from "@/server/auth/page-guards"
import { listWaitingInvitations } from "@/server/services/invitations"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { formatDate } from "@/ui/format"
import { roleLabel } from "@/ui/labels"
import { BackLink, PageIntro } from "@/ui/page-intro"
import { RoleShell } from "@/ui/role-shell"
import { StaffInvitations } from "@/ui/staff-invitations"

export default async function InviteStaffPage() {
  const session = await requirePagePermission("users.manage")
  const [{ roleLabels }, invitations] = await Promise.all([getLiveSchoolConfig(), listWaitingInvitations()])
  const roles = invitableRoles(session.account)

  return (
    <RoleShell title="Invite staff">
      <BackLink href="/admin/users">All users</BackLink>
      <PageIntro>
        Staff cannot sign up by themselves. Send an invitation, and they receive an email with a link to choose a password. The link works for 7 days.
      </PageIntro>
      <StaffInvitations
        roles={roles.map((role) => ({ value: role, label: roleLabel(role, roleLabels) }))}
        invitations={invitations.map((invitation) => ({
          id: invitation.id,
          email: invitation.email,
          role: invitation.role,
          roleName: roleLabel(invitation.role, roleLabels),
          sentBy: invitation.invitedBy,
          sentOn: formatDate(invitation.createdAt),
          expiresOn: formatDate(invitation.expiresAt),
          canManage: roles.some((role) => role === invitation.role),
        }))}
      />
    </RoleShell>
  )
}
