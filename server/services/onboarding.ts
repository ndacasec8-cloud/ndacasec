import { ROLE_HOME } from "@/server/auth/roles"
import type { PortalAccount } from "@/server/services/accounts"
import { getEmployerOnboarding } from "@/server/services/employers"
import { isProfileComplete } from "@/server/services/profiles"

export const completeProfilePath = (role: PortalAccount["role"]) => {
  if (role === "student") return "/student/complete-profile"
  if (role === "alumni") return "/alumni/complete-profile"
  if (role === "employer") return "/employer/complete-profile"
  return ROLE_HOME[role]
}

export const homeForAccount = async (account: PortalAccount) => {
  if (account.role === "student" || account.role === "alumni") {
    if (!(await isProfileComplete(account))) {
      return completeProfilePath(account.role)
    }
  }
  if (account.role === "employer") {
    try {
      const onboarding = await getEmployerOnboarding(account)
      if (onboarding.completeness < 100) {
        return "/employer/complete-profile"
      }
    } catch {
      return "/employer/complete-profile"
    }
  }
  return ROLE_HOME[account.role]
}
