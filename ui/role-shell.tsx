import type { ReactNode } from "react"
import { getPortalSession } from "@/server/auth/session"
import { getLiveSchoolConfig, getPublishedDocument } from "@/server/services/overlay"
import { DashboardFrame } from "@/ui/dashboard-frame"
import { applySidebarLabels, dashboardNav } from "@/ui/dashboard-nav"

export const RoleShell = async ({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) => {
  const school = await getLiveSchoolConfig()
  const document = await getPublishedDocument()
  const session = await getPortalSession()
  const role = session?.account.role ?? "student"
  const nav = applySidebarLabels(
    dashboardNav(role).filter((item) => {
      if (item.href.includes("opportunit") && !school.modules.opportunities) return false
      if (item.href.includes("event") && !school.modules.events) return false
      if (item.href.includes("resource") && !school.modules.resources) return false
      if (item.href.includes("counsel") && !school.modules.counselling) return false
      if (item.href.includes("siwes") && !school.modules.siwes) return false
      if (item.href.includes("directory") && !school.modules.alumni) return false
      return true
    }),
    document.sidebar[role],
  )
  return (
    <DashboardFrame
      shortName={school.shortName}
      logoSrc={school.logoSrc === "/images/hero-bg.jpg" ? "" : school.logoSrc}
      logoAlt={school.logoAlt}
      logoStyle={document.identity.logoStyle}
      portalTitle={document.portalTitles[role]}
      accountLabel={`${school.roleLabels[role === "casec_admin" ? "casecAdmin" : role === "system_admin" ? "systemAdmin" : role]} Account`}
      userName={session?.account.fullName ?? "Account"}
      title={title}
      nav={nav}
    >
      {children}
    </DashboardFrame>
  )
}
