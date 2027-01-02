import Link from "next/link"
import { requirePagePermission } from "@/server/auth/page-guards"
import { listNewsletterIssues, listNewsletterSubscribers } from "@/server/services/newsletter"
import { Button } from "@/ui/button"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { formatDate } from "@/ui/format"
import { textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

const PATH = "/admin/newsletter"

export default async function AdminNewsletterPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePagePermission("content.manage")
  const params = await searchParams
  const filters = {
    query: textParam(params, "query"),
    status: textParam(params, "status"),
  }
  const [rows, issues] = await Promise.all([
    listNewsletterSubscribers(filters),
    listNewsletterIssues(session.account),
  ])
  return (
    <RoleShell
      title="Newsletter"
      description="Draft, preview, test-send, and send issues to confirmed subscribers. Export the subscriber list as CSV."
      actions={
        <div className="flex flex-wrap gap-2">
          <Button href="/admin/newsletter/new">Compose issue</Button>
          <Button href="/api/admin/newsletter?format=csv" variant="secondary">
            Export CSV
          </Button>
        </div>
      }
    >
      <h2 className="text-xl font-semibold">Issues</h2>
      <Table headers={["Subject", "Status", "Sent", "Recipients"]}>
        {issues.map((issue) => (
          <tr key={issue.id} className="border-t border-[var(--color-border)]">
            <td className="px-3 py-3">
              {issue.status === "draft" ? (
                <Link href={`/admin/newsletter/${issue.id}`} className="font-medium text-[var(--color-primary)] underline">
                  {issue.subject}
                </Link>
              ) : (
                issue.subject
              )}
            </td>
            <td className="px-3 py-3">
              <StatusBadge status={issue.status} />
            </td>
            <td className="px-3 py-3">{issue.sentAt ? formatDate(issue.sentAt) : "—"}</td>
            <td className="px-3 py-3">{issue.recipientCount}</td>
          </tr>
        ))}
      </Table>
      <h2 className="mt-8 text-xl font-semibold">Subscribers</h2>
      <FilterToolbar
        path={PATH}
        searchPlaceholder="Search subscriber email..."
        values={filters}
        resultCount={rows.length}
        resultLabel="subscribers"
        fields={[
          {
            key: "status",
            label: "Status",
            type: "select",
            emptyLabel: "All statuses",
            options: [
              { value: "pending", label: "Pending" },
              { value: "confirmed", label: "Confirmed" },
              { value: "unsubscribed", label: "Unsubscribed" },
            ],
          },
        ]}
      />
      <Table headers={["Email", "Status", "Confirmed"]}>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={3} className="px-4 py-6 text-center type-help">
              {filters.query || filters.status ? "No subscribers match these filters." : "No subscribers yet."}
            </td>
          </tr>
        ) : (
          rows.map((row) => (
            <tr key={row.id} className="border-t border-[var(--color-border)]">
              <td className="px-4 py-3 text-sm">{row.email}</td>
              <td className="px-4 py-3">
                <StatusBadge status={row.status} />
              </td>
              <td className="px-4 py-3 text-sm">{row.confirmedAt ? formatDate(row.confirmedAt) : "Waiting"}</td>
            </tr>
          ))
        )}
      </Table>
    </RoleShell>
  )
}
