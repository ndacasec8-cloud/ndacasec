import { requirePageRole } from "@/server/auth/page-guards"
import { listAssignedEvaluations } from "@/server/services/siwes"
import { Button } from "@/ui/button"
import { DocumentLinks } from "@/ui/document-links"
import { RoleShell } from "@/ui/role-shell"
import { SiwesEvaluationForm } from "@/ui/siwes-forms"
import { StatusBadge } from "@/ui/status-badge"

export default async function EmployerSiwesPage() {
  const session = await requirePageRole(["employer"])
  const rows = await listAssignedEvaluations(session.account)
  return (
    <RoleShell
      title="Placement evaluations"
      description="Industrial training placements linked to your organisation."
    >
      {rows.length === 0 ? (
        <>
          <p className="type-help">No placements are assigned to you yet.</p>
          <Button href="/employer" variant="secondary" className="mt-3">
            Back to overview
          </Button>
        </>
      ) : (
        <ul className="space-y-6">
          {rows.map((row) => (
            <li key={row.id} className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium text-[var(--color-heading)]">
                  {row.fullName} · {row.organisationName}
                </p>
                <StatusBadge status={row.status} />
              </div>
              {row.files.length > 0 ? (
                <div className="mt-3">
                  <DocumentLinks
                    files={row.files}
                    labels={{ request: "Request form", placement: "Placement document", report: "Final report" }}
                  />
                </div>
              ) : (
                <p className="mt-3 type-help">No placement files uploaded yet.</p>
              )}
              {row.status === "final_submitted" ? <SiwesEvaluationForm placementId={row.id} /> : null}
            </li>
          ))}
        </ul>
      )}
    </RoleShell>
  )
}
