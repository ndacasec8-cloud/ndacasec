import { requirePageRole } from "@/server/auth/page-guards"
import { getEmployerOnboarding } from "@/server/services/employers"
import { EmployerOnboardingForm } from "@/ui/employer-onboarding-form"
import { RoleShell } from "@/ui/role-shell"

export default async function EmployerOrganisationPage() {
  const session = await requirePageRole(["employer"])
  const data = await getEmployerOnboarding(session.account)
  return (
    <RoleShell title="Organisation">
      <p>Status: {data.organisation.status}</p>
      <p>{data.organisation.name}</p>
      <p>CAC: {data.organisation.cacNumber ?? "Not yet provided"}</p>
      <EmployerOnboardingForm initial={data} />
    </RoleShell>
  )
}
