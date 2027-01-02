import { requirePagePermission } from "@/server/auth/page-guards"
import { listMentoringReports } from "@/server/services/alumni-campus"
import { listMentorshipForStaff } from "@/server/services/mentorship"
import { AdminMentorshipManager } from "@/ui/admin-mentorship-manager"
import { MentoringReports } from "@/ui/mentoring-reports"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"
import { Button } from "@/ui/button"

const PATH = "/admin/mentoring"

export default async function AdminMentoringPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePagePermission("users.manage")
  const params = await searchParams
  const tab = textParam(params, "tab") ?? "requests"
  const filters = {
    query: textParam(params, "query"),
    status: textParam(params, "status"),
    tab,
  }
  const reports = await listMentoringReports(session.account, filters).catch(() => [])
  const staff = await listMentorshipForStaff(session.account)
  const requests = staff.requests.filter((row) => {
    if (tab === "active") return row.status === "accepted"
    if (tab === "requests") return row.status === "pending"
    return true
  }).filter((row) => !filters.query || `${row.mentorName} ${row.requesterName}`.toLowerCase().includes(filters.query.toLowerCase()))
  return (
    <RoleShell title="Mentoring" description="Review requests, active pairs, mentors, and abuse reports.">
      <div className="mb-6 flex flex-wrap gap-2">
        <Button href="/admin/mentoring?tab=requests" variant={tab === "requests" ? "primary" : "secondary"}>Requests</Button>
        <Button href="/admin/mentoring?tab=active" variant={tab === "active" ? "primary" : "secondary"}>Active pairs</Button>
        <Button href="/admin/mentoring?tab=mentors" variant={tab === "mentors" ? "primary" : "secondary"}>Mentors</Button>
        <Button href="/admin/mentoring?tab=reports" variant={tab === "reports" ? "primary" : "secondary"}>Reports</Button>
      </div>
      {tab === "reports" ? (
        <>
          <FilterToolbar
            path={PATH}
            searchPlaceholder="Search mentoring reports..."
            values={filters}
            preserve={{ tab }}
            resultCount={reports.length}
            resultLabel="reports"
            fields={[{ key: "status", label: "Status", type: "select", emptyLabel: "All statuses", options: [{ value: "open", label: "Open" }, { value: "closed", label: "Closed" }] }]}
          />
          <MentoringReports
            initialRows={reports.map((row) => ({
              id: row.id,
              reason: row.reason,
              status: row.status,
              createdAt: row.createdAt.toISOString(),
              reporterName: row.reporterName,
              reporterEmail: row.reporterEmail,
              about: row.reportedName ?? (row.mentoringRequestId ? "Mentoring request" : "Not named"),
            }))}
          />
        </>
      ) : (
        <AdminMentorshipManager
          tab={tab}
          requests={requests}
          mentors={staff.mentors}
        />
      )}
    </RoleShell>
  )
}
