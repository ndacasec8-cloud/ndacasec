import { requirePagePermission } from "@/server/auth/page-guards"
import { listAtRisk, listCaseSubjects, listFollowUps } from "@/server/services/case-notes"
import { AtRiskManager } from "@/ui/at-risk-manager"
import { CaseNoteForm } from "@/ui/counselling-forms"
import { formatDateTime } from "@/ui/format"
import { academicSummary } from "@/ui/academic-summary"
import { facultyDepartmentFields } from "@/ui/campus-filters"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

const PATH = "/counsellor/cases"

export default async function CounsellorCasesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePagePermission("case_note.write")
  const params = await searchParams
  const filters = {
    query: textParam(params, "query"),
    status: textParam(params, "status"),
    reason: textParam(params, "reason"),
    faculty: textParam(params, "faculty"),
    department: textParam(params, "department"),
    level: textParam(params, "level"),
    graduationYear: textParam(params, "graduationYear"),
  }
  const year = filters.graduationYear ? Number(filters.graduationYear) : undefined
  const [school, flags, tasks, subjects] = await Promise.all([
    getLiveSchoolConfig(),
    listAtRisk(session.account, {
      query: filters.query,
      reason: filters.reason,
      faculty: filters.faculty,
      department: filters.department,
      level: filters.level,
      graduationYear: year,
    }),
    listFollowUps(session.account, { query: filters.query, status: filters.status }),
    listCaseSubjects(session.account),
  ])
  const visibleSubjects = subjects.filter((subject) => {
    if (filters.faculty && subject.faculty !== filters.faculty) return false
    if (filters.department && subject.department !== filters.department) return false
    if (filters.level && subject.level !== filters.level) return false
    if (year && subject.graduationYear !== year) return false
    if (filters.query) {
      const term = filters.query.toLowerCase()
      if (!subject.fullName.toLowerCase().includes(term) && !subject.email.toLowerCase().includes(term)) return false
    }
    return true
  })
  return (
    <RoleShell
      title="Case notes and at-risk list"
      description="Case notes for students and graduates you support."
    >
      <FilterToolbar
        path={PATH}
        searchPlaceholder="Search at-risk flags and follow-ups..."
        values={filters}
        resultCount={flags.length + tasks.length}
        resultLabel="records"
        fields={[
          {
            key: "status",
            label: "Follow-up status",
            type: "select",
            emptyLabel: "All follow-up statuses",
            options: [
              { value: "open", label: "Open" },
              { value: "done", label: "Done" },
            ],
          },
          {
            key: "reason",
            label: "At-risk reason",
            type: "select",
            emptyLabel: "All reasons",
            options: [
              { value: "empty_profile", label: "Empty profile" },
              { value: "no_applications", label: "No applications" },
              { value: "missed_appointments", label: "Missed appointments" },
              { value: "staff_judgement", label: "Staff judgement" },
            ],
          },
          ...facultyDepartmentFields(school),
          { key: "level", label: "Level", type: "text", emptyLabel: "Any", placeholder: "For example 400" },
          { key: "graduationYear", label: "Graduation year", type: "text", emptyLabel: "Any", placeholder: "YYYY" },
        ]}
      />
      <AtRiskManager
        initialFlags={flags.map((flag) => ({
          id: flag.id,
          subjectAccountId: flag.subjectAccountId,
          fullName: `${flag.fullName} · ${academicSummary(flag)}`,
          reasonCategory: flag.reasonCategory,
          source: flag.source,
          note: flag.note,
        }))}
      />
      <h2 className="mt-8 text-2xl font-semibold">Follow-up tasks</h2>
      <Table headers={["Title", "Due", "Status"]}>
        {tasks.length === 0 ? (
          <tr>
            <td colSpan={3} className="px-3 py-6 text-center type-help">
              No follow-ups match these filters.
            </td>
          </tr>
        ) : (
          tasks.map((task) => (
            <tr key={task.id} className="border-t border-[var(--color-border)]">
              <td className="px-3 py-3">{task.title}</td>
              <td className="px-3 py-3">{formatDateTime(task.dueAt)}</td>
              <td className="px-3 py-3">{task.status}</td>
            </tr>
          ))
        )}
      </Table>
      <CaseNoteForm subjects={visibleSubjects} />
    </RoleShell>
  )
}
