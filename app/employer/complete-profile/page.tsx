import { requirePageRole } from "@/server/auth/page-guards"
import { getEmployerOnboarding } from "@/server/services/employers"
import { getPublishedDocument } from "@/server/services/overlay"
import { AvatarField } from "@/ui/avatar-field"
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
      <AvatarField
        accountId={session.account.id}
        name={session.account.fullName}
        ready={session.account.avatarStatus === "ready"}
        version={session.account.avatarUpdatedAt?.getTime() ?? null}
      />
      <EmployerOnboardingForm initial={data} copy={document.profile} />
    </RoleShell>
  )
}
