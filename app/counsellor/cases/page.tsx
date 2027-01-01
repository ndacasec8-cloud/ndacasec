import { requirePagePermission } from "@/server/auth/page-guards"
import { listAtRisk, listFollowUps } from "@/server/services/case-notes"
import { CaseNoteForm } from "@/ui/counselling-forms"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function CounsellorCasesPage() {
  const session = await requirePagePermission("case_note.write")
  const [flags, tasks] = await Promise.all([
    listAtRisk(session.account),
    listFollowUps(session.account),
  ])
  return (
    <RoleShell title="Case notes and at-risk list">
      <Table headers={["Student", "Reason", "Source"]}>
        {flags.map((flag) => (
          <tr key={flag.id} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3">{flag.fullName}</td>
            <td className="px-3 py-3">{flag.reasonCategory.replaceAll("_", " ")}</td>
            <td className="px-3 py-3">{flag.source}</td>
          </tr>
        ))}
      </Table>
      <h2 className="mt-8 text-2xl font-semibold">Follow-up tasks</h2>
      <Table headers={["Title", "Due", "Status"]}>
        {tasks.map((task) => (
          <tr key={task.id} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3">{task.title}</td>
            <td className="px-3 py-3">{task.dueAt.toISOString()}</td>
            <td className="px-3 py-3">{task.status}</td>
          </tr>
        ))}
      </Table>
      <CaseNoteForm />
    </RoleShell>
  )
}
