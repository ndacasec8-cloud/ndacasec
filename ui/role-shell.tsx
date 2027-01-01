import type { ReactNode } from "react"
import { getPortalSession } from "@/server/auth/session"
import { getLiveSchoolConfig, getPublishedDocument } from "@/server/services/overlay"
import { DashboardFrame } from "@/ui/dashboard-frame"
import { dashboardNav } from "@/ui/dashboard-nav"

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
  const labels = new Map((document.sidebar[role] ?? []).map((item) => [item.href, item.label]))
  const nav = dashboardNav(role)
    .filter((item) => {
      if (item.href.includes("opportunit") && !school.modules.opportunities) return false
      if (item.href.includes("event") && !school.modules.events) return false
      if (item.href.includes("resource") && !school.modules.resources) return false
      if (item.href.includes("counsel") && !school.modules.counselling) return false
      if (item.href.includes("siwes") && !school.modules.siwes) return false
      if (item.href.includes("directory") && !school.modules.alumni) return false
      return true
    })
    .map((item) => ({ ...item, label: labels.get(item.href) ?? item.label }))
  return (
    <DashboardFrame
      shortName={school.shortName}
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
