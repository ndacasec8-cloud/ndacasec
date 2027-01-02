import { requirePagePermission } from "@/server/auth/page-guards"
import { listEnquiries } from "@/server/services/enquiries"
import { EnquiryInbox } from "@/ui/enquiry-inbox"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { Pagination } from "@/ui/pagination"
import { buildHref, pageParam, textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"

const PATH = "/admin/enquiries"

export default async function AdminEnquiriesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePagePermission("content.manage")
  const params = await searchParams
  const filters = {
    query: textParam(params, "query"),
    status: textParam(params, "status"),
    category: textParam(params, "category") ?? textParam(params, "query"),
    from: textParam(params, "from"),
    to: textParam(params, "to"),
  }
  const result = await listEnquiries({
    actor: session.account,
    status: filters.status,
    category: filters.category,
    from: filters.from,
    to: filters.to,
    page: pageParam(params),
  })
  return (
    <RoleShell
      title="Support and enquiries"
      description="Messages from the public contact form and from people who need support. Reply or close each one."
    >
      <FilterToolbar
        path={PATH}
        searchPlaceholder="Search enquiries..."
        searchKey="category"
        values={{
          category: filters.category,
          status: filters.status,
          from: filters.from,
          to: filters.to,
        }}
        resultCount={result.total}
        resultLabel="records"
        fields={[
          {
            key: "status",
            label: "Status",
            type: "select",
            emptyLabel: "All",
            options: [
              { value: "open", label: "Open" },
              { value: "closed", label: "Closed" },
            ],
          },
          { key: "category", label: "Category", type: "text", emptyLabel: "Any", placeholder: "Subject contains…" },
          { key: "from", label: "From date", type: "date", emptyLabel: "Any" },
          { key: "to", label: "To date", type: "date", emptyLabel: "Any" },
        ]}
      />
      <EnquiryInbox
        initialRows={result.rows.map((row) => ({
          id: row.id,
          name: row.name,
          email: row.email,
          subject: row.subject,
          message: row.message,
          status: row.status,
          createdAt: row.createdAt.toISOString(),
        }))}
      />
      <Pagination
        page={result.page}
        pageSize={result.pageSize}
        total={result.total}
        noun={{ one: "enquiry", many: "enquiries" }}
        hrefFor={(page) => buildHref(PATH, { ...filters, page })}
      />
    </RoleShell>
  )
}
