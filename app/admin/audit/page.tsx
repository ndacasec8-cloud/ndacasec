import { ScrollText } from "lucide-react"
import { ACTION_GROUPS, isActionGroup } from "@/server/audit/labels"
import { requirePagePermission } from "@/server/auth/page-guards"
import { listAuditEntries } from "@/server/services/audit"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { AuditList } from "@/ui/audit-list"
import { EmptyState } from "@/ui/empty-state"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { Pagination } from "@/ui/pagination"
import { buildHref, pageParam, textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"

const PATH = "/admin/audit"

export default async function AdminAuditPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePagePermission("audit.read")
  const params = await searchParams
  const group = textParam(params, "group")
  const filters = {
    person: textParam(params, "person") ?? textParam(params, "query"),
    group: isActionGroup(group) ? group : undefined,
    from: textParam(params, "from"),
    to: textParam(params, "to"),
  }
  const { roleLabels } = await getLiveSchoolConfig()
  const result = await listAuditEntries({
    ...filters,
    roleLabels,
    permissions: session.permissions,
    page: pageParam(params),
  })
  const filtered = Object.values(filters).some(Boolean)

  return (
    <RoleShell
      title="Audit trail"
      description="Every important action on the portal, newest first. Narrow by who did it, what they did, or a date range."
    >
      <FilterToolbar
        path={PATH}
        searchPlaceholder="Search by actor..."
        searchKey="person"
        values={{
          person: filters.person,
          group: filters.group,
          from: filters.from,
          to: filters.to,
        }}
        resultCount={result.total}
        resultLabel="records"
        fields={[
          {
            key: "group",
            label: "Action",
            type: "select",
            emptyLabel: "All",
            options: Object.entries(ACTION_GROUPS).map(([key, value]) => ({ value: key, label: value.label })),
          },
          { key: "from", label: "From date", type: "date", emptyLabel: "Any" },
          { key: "to", label: "To date", type: "date", emptyLabel: "Any" },
        ]}
      />
      {result.rows.length === 0 ? (
        <EmptyState icon={<ScrollText size={28} aria-hidden="true" />} title="No records found">
          {filtered ? "Try a different name, type of action or date range." : "Activity appears here as people use the portal."}
        </EmptyState>
      ) : (
        <div className="rounded border border-[var(--color-border)] bg-[var(--color-card)] px-4">
          <AuditList entries={result.rows} roleLabels={roleLabels} />
        </div>
      )}
      <Pagination
        page={result.page}
        pageSize={result.pageSize}
        total={result.total}
        noun={{ one: "record", many: "records" }}
        hrefFor={(page) => buildHref(PATH, { ...filters, page })}
      />
    </RoleShell>
  )
}
