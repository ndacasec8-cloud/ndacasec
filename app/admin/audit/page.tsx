import { ScrollText } from "lucide-react"
import { ACTION_GROUPS, isActionGroup } from "@/server/audit/labels"
import { requirePagePermission } from "@/server/auth/page-guards"
import { listAuditEntries } from "@/server/services/audit"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { AuditList } from "@/ui/audit-list"
import { EmptyState } from "@/ui/empty-state"
import { Field, Input, Select } from "@/ui/field"
import { FilterBar } from "@/ui/filter-bar"
import { PageIntro } from "@/ui/page-intro"
import { Pagination } from "@/ui/pagination"
import { buildHref, pageParam, textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"

const PATH = "/admin/audit"

export default async function AdminAuditPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePagePermission("audit.read")
  const params = await searchParams
  const group = textParam(params, "group")
  const filters = {
    person: textParam(params, "person"),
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
    <RoleShell title="Audit trail">
      <PageIntro>
        A permanent record of who did what, and when. Nobody can change or delete these records.
      </PageIntro>
      <FilterBar path={PATH} filtered={filtered}>
        <Field id="person" label="Person who did it">
          <Input id="person" name="person" type="search" placeholder="Name or email" defaultValue={filters.person} />
        </Field>
        <Field id="group" label="Type of action">
          <Select id="group" name="group" defaultValue={filters.group ?? ""}>
            <option value="">All actions</option>
            {Object.entries(ACTION_GROUPS).map(([key, value]) => (
              <option key={key} value={key}>{value.label}</option>
            ))}
          </Select>
        </Field>
        <Field id="from" label="From date">
          <Input id="from" name="from" type="date" defaultValue={filters.from} />
        </Field>
        <Field id="to" label="To date">
          <Input id="to" name="to" type="date" defaultValue={filters.to} />
        </Field>
      </FilterBar>
      {result.rows.length === 0 ? (
        <EmptyState icon={<ScrollText size={28} aria-hidden="true" />} title="No records found">
          {filtered ? "Try a different name, type of action or date range." : "Activity appears here as people use the portal."}
        </EmptyState>
      ) : (
        <div className="rounded border border-gray-200 bg-white px-4">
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
