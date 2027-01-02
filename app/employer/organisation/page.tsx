import { requirePageRole } from "@/server/auth/page-guards"
import { getEmployerOnboarding } from "@/server/services/employers"
import { getPublishedDocument } from "@/server/services/overlay"
import { AvatarField } from "@/ui/avatar-field"
import { EmployerOnboardingForm } from "@/ui/employer-onboarding-form"
import { RoleShell } from "@/ui/role-shell"

export default async function EmployerOrganisationPage() {
  const session = await requirePageRole(["employer"])
  const document = await getPublishedDocument()
  const data = await getEmployerOnboarding(session.account)
  return (
    <RoleShell
      title="Organisation"
      description="Organisation details and documents for centre review."
    >
      <AvatarField
        accountId={session.account.id}
        name={session.account.fullName}
        ready={session.account.avatarStatus === "ready"}
        version={session.account.avatarUpdatedAt?.getTime() ?? null}
      />
      <p className="mb-4 type-help">Status: {data.organisation.status}</p>
      <EmployerOnboardingForm initial={data} copy={document.profile} />
    </RoleShell>
  )
}
