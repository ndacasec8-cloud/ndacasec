import type { ReactNode } from "react"
import { getPortalSession } from "@/server/auth/session"
import { getSchoolConfig } from "@/server/config/school"
import { DashboardFrame } from "@/ui/dashboard-frame"
import { dashboardNav, portalTitle } from "@/ui/dashboard-nav"

export const RoleShell = async ({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) => {
  const school = getSchoolConfig()
  const session = await getPortalSession()
  const role = session?.account.role ?? "student"
  return (
    <DashboardFrame
      shortName={school.shortName}
      portalTitle={portalTitle(role)}
      accountLabel={`${school.roleLabels[role === "casec_admin" ? "casecAdmin" : role === "system_admin" ? "systemAdmin" : role]} Account`}
      userName={session?.account.fullName ?? "Account"}
      title={title}
      nav={dashboardNav(role)}
    >
      {children}
    </DashboardFrame>
  )
}
