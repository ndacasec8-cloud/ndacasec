import { requirePageRole } from "@/server/auth/page-guards"
import { searchSiwes } from "@/server/services/siwes"
import { SiwesStaffActions } from "@/ui/siwes-forms"
import { RoleShell } from "@/ui/role-shell"

export default async function AdminSiwesPage() {
  const session = await requirePageRole(["casec_admin"])
  const rows = await searchSiwes({ actor: session.account })
  return (
    <RoleShell title="Industrial training queue">
      <ul className="space-y-6">
        {rows.map((row) => (
          <li key={row.id} className="rounded-[var(--radius)] border border-[var(--color-border)] p-4">
            <p>
              {row.fullName} · {row.organisationName} · {row.status.replaceAll("_", " ")}
            </p>
            <SiwesStaffActions placementId={row.id} status={row.status} />
          </li>
        ))}
      </ul>
    </RoleShell>
  )
}
