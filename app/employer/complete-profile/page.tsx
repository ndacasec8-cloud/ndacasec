import { requirePageRole } from "@/server/auth/page-guards"
import { getEmployerOnboarding } from "@/server/services/employers"
import { getPublishedDocument } from "@/server/services/overlay"
import { EmployerOnboardingForm } from "@/ui/employer-onboarding-form"
import { ProfileBanner } from "@/ui/profile-banner"
import { RoleShell } from "@/ui/role-shell"

export default async function EmployerCompleteProfilePage() {
  const session = await requirePageRole(["employer"])
  const document = await getPublishedDocument()
  const data = await getEmployerOnboarding(session.account)
  return (
    <RoleShell
      title={document.profile.completeTitle}
      description="Finish your organisation profile and upload required documents."
    >
      <ProfileBanner title={document.profile.completeTitle} intro={document.profile.intro} />
      <EmployerOnboardingForm initial={data} copy={document.profile} />
    </RoleShell>
  )
}
