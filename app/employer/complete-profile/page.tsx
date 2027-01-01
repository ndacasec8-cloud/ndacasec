import { requirePageRole } from "@/server/auth/page-guards"
import { getEmployerOnboarding } from "@/server/services/employers"
import { EmployerOnboardingForm } from "@/ui/employer-onboarding-form"
import { RoleShell } from "@/ui/role-shell"

export default async function EmployerCompleteProfilePage() {
  const session = await requirePageRole(["employer"])
  const data = await getEmployerOnboarding(session.account)
  return (
    <RoleShell title="Complete your profile">
      <EmployerOnboardingForm initial={data} />
    </RoleShell>
  )
}
