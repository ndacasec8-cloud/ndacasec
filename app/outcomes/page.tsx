import { requirePageRole } from "@/server/auth/page-guards"
import { listOwnOutcomeSurveys } from "@/server/services/alumni-campus"
import { OutcomeForm } from "@/ui/alumni-forms"
import { formatDate } from "@/ui/format"
import { RoleShell } from "@/ui/role-shell"

export default async function OutcomesPage() {
  const session = await requirePageRole(["alumni"])
  const rows = await listOwnOutcomeSurveys(session.account)
  return (
    <RoleShell
      title="Outcome surveys"
      description="Tell the centre where you are after graduation."
    >
      {rows.length === 0 ? <p>No outcome survey has been opened for this account.</p> : null}
      {rows.map((row) => {
        const open = row.open
        return (
          <section key={row.id} className="mb-6">
            <p>
              {row.wave} · opens {formatDate(row.opensAt)} · closes {formatDate(row.closesAt)}
              {row.submittedAt ? " · submitted" : ""}
            </p>
            {open ? <OutcomeForm wave={row.wave === "12m" ? "12m" : "6m"} /> : null}
            {!open && !row.submittedAt ? <p>This survey window is closed.</p> : null}
          </section>
        )
      })}
    </RoleShell>
  )
}
