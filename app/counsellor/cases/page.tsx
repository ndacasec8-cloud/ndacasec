import { requirePagePermission } from "@/server/auth/page-guards"
import { listAtRisk, listCaseSubjects, listFollowUps } from "@/server/services/case-notes"
import { AtRiskManager } from "@/ui/at-risk-manager"
import { CaseNoteForm } from "@/ui/counselling-forms"
import { StudentAdminNav } from "@/ui/admin-section-nav"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function CounsellorCasesPage() {
  const session = await requirePagePermission("case_note.write")
  const [flags, tasks, subjects] = await Promise.all([
    listAtRisk(session.account),
    listFollowUps(session.account),
    listCaseSubjects(session.account),
  ])
  return (
    <RoleShell title="Case notes and at-risk list">
      <StudentAdminNav current="/counsellor/cases" />
      <AtRiskManager
        initialFlags={flags.map((flag) => ({
          id: flag.id,
          subjectAccountId: flag.subjectAccountId,
          fullName: flag.fullName,
          reasonCategory: flag.reasonCategory,
          source: flag.source,
          note: flag.note,
        }))}
      />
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
      <CaseNoteForm subjects={subjects} />
    </RoleShell>
  )
}
