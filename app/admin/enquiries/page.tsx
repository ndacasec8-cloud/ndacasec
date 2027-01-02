import { requirePagePermission } from "@/server/auth/page-guards"
import { listEnquiries } from "@/server/services/enquiries"
import { EnquiryInbox } from "@/ui/enquiry-inbox"
import { Field, Select } from "@/ui/field"
import { FilterBar } from "@/ui/filter-bar"
import { PageIntro } from "@/ui/page-intro"
import { Pagination } from "@/ui/pagination"
import { buildHref, pageParam, textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"

const PATH = "/admin/enquiries"

export default async function AdminEnquiriesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePagePermission("content.manage")
  const params = await searchParams
  const status = textParam(params, "status")
  const result = await listEnquiries({
    actor: session.account,
    status,
    page: pageParam(params),
  })
  return (
    <RoleShell title="Support and enquiries">
      <PageIntro>
        Messages sent from the contact page. Closing an enquiry does not send a reply.
      </PageIntro>
      <FilterBar path={PATH} filtered={Boolean(status)}>
        <Field id="status" label="Status">
          <Select id="status" name="status" defaultValue={status ?? ""}>
            <option value="">All statuses</option>
            <option value="open">Open</option>
            <option value="closed">Closed</option>
          </Select>
        </Field>
      </FilterBar>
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
        hrefFor={(page) => buildHref(PATH, { status, page })}
      />
    </RoleShell>
  )
}
