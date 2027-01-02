import { requirePagePermission } from "@/server/auth/page-guards"
import { listNewsletterSubscribers } from "@/server/services/newsletter"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

const PATH = "/admin/newsletter"

export default async function AdminNewsletterPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requirePagePermission("content.manage")
  const params = await searchParams
  const filters = {
    query: textParam(params, "query"),
    status: textParam(params, "status"),
  }
  const rows = await listNewsletterSubscribers(filters)
  return (
    <RoleShell
      title="Newsletter"
      description="Compose and send newsletters to students, graduates, or employers."
    >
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
            <tr key={row.id} className="border-t border-gray-200">
              <td className="px-4 py-3 text-sm">{row.email}</td>
              <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
              <td className="px-4 py-3 text-sm">{row.confirmedAt ? row.confirmedAt.toISOString().slice(0, 10) : "Waiting"}</td>
            </tr>
          ))
        )}
      </Table>
    </RoleShell>
  )
}
