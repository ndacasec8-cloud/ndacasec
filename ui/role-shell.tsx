import type { ReactNode } from "react"
import { getPortalSession } from "@/server/auth/session"
import { uploadedLogo } from "@/server/customiser/document"
import { getLiveSchoolConfig, getPublishedDocument } from "@/server/services/overlay"
import { getSetting } from "@/server/services/settings"
import { DashboardFrame } from "@/ui/dashboard-frame"
import { applySidebarLabels, dashboardNavGroups } from "@/ui/dashboard-nav"
import { roleLabel } from "@/ui/labels"

export const RoleShell = async ({
  title,
  description,
  actions,
  children,
}: {
  title: string
  description?: string
  actions?: ReactNode
  children: ReactNode
}) => {
  const school = await getLiveSchoolConfig()
  const document = await getPublishedDocument()
  const session = await getPortalSession()
  const role = session?.account.role ?? "student"
  const permissions = new Set(session?.permissions ?? [])
  const alumniCounselling = role === "alumni" ? Boolean(await getSetting("alumniCounsellingEnabled")) : true
  const groups = dashboardNavGroups(role)
    .map((group) => ({
      heading: group.heading,
      items: applySidebarLabels(
        group.items.filter((item) => {
          if (item.permission && !permissions.has(item.permission)) return false
          if (item.module && !school.modules[item.module]) return false
          if (role === "alumni" && item.href === "/counselling" && !alumniCounselling) return false
          return true
        }),
        document.sidebar[role],
      ),
    }))
    .filter((group) => group.items.length > 0)
  return (
    <DashboardFrame
      shortName={school.shortName}
      logo={uploadedLogo(document.identity)}
      logoStyle={document.identity.logoStyle}
      portalTitle={document.portalTitles[role]}
      accountLabel={`${roleLabel(role, school.roleLabels)} Account`}
      userName={session?.account.fullName ?? "Account"}
      accountId={session?.account.id}
      avatarReady={session?.account.avatarStatus === "ready"}
      avatarVersion={session?.account.avatarUpdatedAt?.getTime() ?? null}
      title={title}
      description={description}
      actions={actions}
      groups={groups}
    >
      {children}
    </DashboardFrame>
  )
}
