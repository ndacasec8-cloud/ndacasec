import { requirePagePermission } from "@/server/auth/page-guards"
import { getSchoolConfig } from "@/server/config/school"
import { listOwnSiwes } from "@/server/services/siwes"
import { SiwesRequestForm, SiwesStudentActions } from "@/ui/siwes-forms"
import { RoleShell } from "@/ui/role-shell"

export default async function SiwesPage() {
  const session = await requirePagePermission("siwes.self")
  const school = getSchoolConfig()
  const rows = await listOwnSiwes(session.account)
  return (
    <RoleShell
      title={school.industrialTrainingLabel}
      description="Request industrial training and track placement documents."
    >
      <SiwesRequestForm />
      <ul className="space-y-6">
        {rows.map((row) => (
          <li key={row.id} className="rounded-[var(--radius)] border border-[var(--color-border)] p-4">
            <p>
              {row.organisationName} · {row.status.replaceAll("_", " ")}
            </p>
            <SiwesStudentActions placementId={row.id} status={row.status} />
          </li>
        ))}
      </ul>
    </RoleShell>
  )
}
