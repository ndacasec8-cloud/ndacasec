import { requirePageRole } from "@/server/auth/page-guards"
import { getOrganisationForAccount } from "@/server/services/employers"
import { OrganisationPackForm } from "@/ui/organisation-pack-form"
import { RoleShell } from "@/ui/role-shell"

export default async function EmployerOrganisationPage() {
  const session = await requirePageRole(["employer"])
  const data = await getOrganisationForAccount(session.account)
  return (
    <RoleShell title="Organisation">
      <p>Status: {data.organisation.status}</p>
      <p>{data.organisation.name}</p>
      <p>CAC: {data.organisation.cacNumber}</p>
      <p>Documents on file: {data.documents.length} of 3 required.</p>
      <OrganisationPackForm />
    </RoleShell>
  )
}
