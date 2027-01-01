import { requirePageRole } from "@/server/auth/page-guards"
import { getEmployerOnboarding } from "@/server/services/employers"
import { getPublishedDocument } from "@/server/services/overlay"
import { EmployerOnboardingForm } from "@/ui/employer-onboarding-form"
import { RoleShell } from "@/ui/role-shell"

export default async function EmployerOrganisationPage() {
  const session = await requirePageRole(["employer"])
  const document = await getPublishedDocument()
  const data = await getEmployerOnboarding(session.account)
  return (
    <RoleShell title="Organisation">
      <p className="mb-4 text-sm text-gray-600">Status: {data.organisation.status}</p>
      <EmployerOnboardingForm initial={data} copy={document.profile} />
    </RoleShell>
  )
}
