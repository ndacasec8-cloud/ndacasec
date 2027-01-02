import { requirePageRole } from "@/server/auth/page-guards"
import { listEmployerApplications } from "@/server/services/recruitment"
import { Button } from "@/ui/button"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { formatDate } from "@/ui/format"
import { RoleShell } from "@/ui/role-shell"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"
import { textParam, type SearchParams } from "@/ui/query"

export default async function EmployerApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const session = await requirePageRole(["employer"])
  const params = await searchParams
  const filters = {
    listing: textParam(params, "listing"),
    status: textParam(params, "status"),
    from: textParam(params, "from"),
    to: textParam(params, "to"),
  }
  const result = await listEmployerApplications({
    actor: session.account,
    opportunityId: filters.listing,
    status: filters.status,
    from: filters.from,
    to: filters.to,
  })
  const csv = new URLSearchParams()
  if (filters.listing) csv.set("listing", filters.listing)
  if (filters.status) csv.set("status", filters.status)
  if (filters.from) csv.set("from", filters.from)
  if (filters.to) csv.set("to", filters.to)
  csv.set("format", "csv")
  return (
    <RoleShell
      title="All applicants"
      description="Applications across your listings."
      actions={
        <Button href={`/api/employer/applications?${csv.toString()}`} variant="secondary">
          Export CSV
        </Button>
      }
    >
      <FilterToolbar
        path="/employer/applications"
        searchPlaceholder="Filter applicants"
        values={filters}
        resultCount={result.rows.length}
        fields={[
          {
            key: "listing",
            label: "Listing",
            type: "select",
            emptyLabel: "All listings",
            options: result.listings.map((listing) => ({ value: listing.id, label: listing.title })),
          },
          {
            key: "status",
            label: "Status",
            type: "select",
            emptyLabel: "All",
            options: [
              { value: "submitted", label: "Submitted" },
              { value: "under_review", label: "Under review" },
              { value: "shortlisted", label: "Shortlisted" },
              { value: "interview_scheduled", label: "Interview" },
              { value: "selected", label: "Selected" },
              { value: "rejected", label: "Rejected" },
            ],
          },
          { key: "from", label: "From", type: "date", emptyLabel: "Any" },
          { key: "to", label: "To", type: "date", emptyLabel: "Any" },
        ]}
      />
      <Table headers={["Applicant", "Listing", "Status", "Submitted"]}>
        {result.rows.map((row) => (
          <tr key={row.id} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3">{row.fullName}</td>
            <td className="px-3 py-3">{row.title}</td>
            <td className="px-3 py-3">
              <StatusBadge status={row.status} />
            </td>
            <td className="px-3 py-3">{formatDate(row.submittedAt)}</td>
          </tr>
        ))}
      </Table>
    </RoleShell>
  )
}
