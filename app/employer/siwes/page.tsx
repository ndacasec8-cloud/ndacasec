import { requirePageRole } from "@/server/auth/page-guards"
import { listAssignedEvaluations } from "@/server/services/siwes"
import { SiwesEvaluationForm } from "@/ui/siwes-forms"
import { RoleShell } from "@/ui/role-shell"

export default async function EmployerSiwesPage() {
  const session = await requirePageRole(["employer"])
  const rows = await listAssignedEvaluations(session.account)
  return (
    <RoleShell title="Placement evaluations">
      <ul className="space-y-6">
        {rows.map((row) => (
          <li key={row.id} className="rounded-[var(--radius)] border border-[var(--color-border)] p-4">
            <p>
              {row.organisationName} · {row.status.replaceAll("_", " ")}
            </p>
            {row.status === "final_submitted" ? <SiwesEvaluationForm placementId={row.id} /> : null}
          </li>
        ))}
      </ul>
    </RoleShell>
  )
}
