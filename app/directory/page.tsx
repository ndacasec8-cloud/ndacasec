import { requirePageSession } from "@/server/auth/page-guards"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { listMentoringRequests, searchDirectory } from "@/server/services/alumni-campus"
import {
  DirectoryPreferenceForm,
  MentoringDecisionForm,
  MentoringReportForm,
  MentoringRequestForm,
} from "@/ui/alumni-forms"
import { Button } from "@/ui/button"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

const PATH = "/directory"

export default async function DirectoryPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePageSession()
  if (
    session.account.role !== "student" &&
    session.account.role !== "alumni" &&
    session.account.role !== "casec_admin" &&
    session.account.role !== "system_admin"
  ) {
    return (
      <RoleShell
        title="Alumni directory"
        description="Find graduates who have chosen to appear in the directory."
      >
        <p>The directory is available to signed-in students and alumni.</p>
      </RoleShell>
    )
  }
  const params = await searchParams
  const filters = {
    query: textParam(params, "query"),
    department: textParam(params, "department"),
    graduationYear: textParam(params, "graduationYear"),
  }
  const school = await getLiveSchoolConfig()
  const rows = await searchDirectory({
    viewer: session.account,
    query: filters.query,
    department: filters.department,
    graduationYear: filters.graduationYear ? Number(filters.graduationYear) : undefined,
  })
  const mentoring =
    session.account.role === "student" || session.account.role === "alumni"
      ? await listMentoringRequests(session.account)
      : []
  return (
    <RoleShell title="Alumni directory">
      {session.account.role === "alumni" ? <DirectoryPreferenceForm /> : null}
      <FilterToolbar
        path={PATH}
        searchPlaceholder="Search alumni..."
        values={filters}
        resultCount={rows.length}
        resultLabel="alumni"
        fields={[
          {
            key: "department",
            label: "Department",
            type: "select",
            emptyLabel: "All departments",
            options: school.departments.map((department) => ({ value: department, label: department })),
          },
          {
            key: "graduationYear",
            label: "Graduation year",
            type: "text",
            placeholder: "e.g. 2024",
            emptyLabel: "Any year",
          },
        ]}
      />
      <Table headers={["Name", "Department", "Year", "Mentoring"]}>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={4} className="px-3 py-6 text-center">
              <p className="type-help">No alumni match these filters.</p>
              <Button href="/alumni-connect" variant="secondary" className="mt-3">
                Learn about Alumni Connect
              </Button>
            </td>
          </tr>
        ) : (
          rows.map((row) => (
            <tr key={row.accountId} className="border-t border-[var(--color-border)]">
              <td className="px-3 py-3">{row.fullName}</td>
              <td className="px-3 py-3">{row.department ?? "—"}</td>
              <td className="px-3 py-3">{row.graduationYear ?? "—"}</td>
              <td className="px-3 py-3">
                <div className="space-y-2">
                  {row.mentoringAvailable && session.account.role === "student" ? (
                    <MentoringRequestForm mentorAccountId={row.accountId} />
                  ) : row.mentoringAvailable ? (
                    "Available"
                  ) : (
                    "—"
                  )}
                  {session.account.role === "student" || session.account.role === "alumni" ? (
                    <MentoringReportForm directoryAccountId={row.accountId} />
                  ) : null}
                </div>
              </td>
            </tr>
          ))
        )}
      </Table>
      {mentoring.length > 0 ? (
        <div className="mt-8 space-y-4">
          <h2 className="text-2xl font-semibold">Mentoring requests</h2>
          {mentoring.map((request) => (
            <div key={request.id} className="rounded-[var(--radius)] border border-[var(--color-border)] p-4">
              <p>
                {request.status} · {request.message}
              </p>
              {session.account.role === "alumni" && request.status === "pending" ? (
                <MentoringDecisionForm requestId={request.id} />
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </RoleShell>
  )
}
