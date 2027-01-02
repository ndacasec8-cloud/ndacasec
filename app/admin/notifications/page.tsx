import { requirePagePermission } from "@/server/auth/page-guards"
import { listDeliveryLog, listNotificationEvents } from "@/server/services/notifications"
import { listEmailTemplates } from "@/server/services/notification-templates"
import { getPublishedDocument } from "@/server/services/overlay"
import { AdminNotifications } from "@/ui/admin-notifications"
import { Field, Select } from "@/ui/field"
import { FilterBar } from "@/ui/filter-bar"
import { PageIntro } from "@/ui/page-intro"
import { Pagination } from "@/ui/pagination"
import { buildHref, pageParam, textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"

const PATH = "/admin/notifications"

export default async function AdminNotificationsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePagePermission("content.manage")
  const params = await searchParams
  const status = textParam(params, "status")
  const [overlay, delivery, templates, events] = await Promise.all([
    getPublishedDocument(),
    listDeliveryLog({
      actor: session.account,
      status,
      page: pageParam(params),
    }),
    listEmailTemplates(),
    listNotificationEvents(),
  ])

  return (
    <RoleShell title="Notifications">
      <PageIntro>
        Edit email template wording, choose portal or email delivery where it is safe, and retry failed deliveries.
      </PageIntro>
      <FilterBar path={PATH} filtered={Boolean(status)}>
        <Field id="status" label="Delivery status">
          <Select id="status" name="status" defaultValue={status ?? ""}>
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
          </Select>
        </Field>
      </FilterBar>
      <AdminNotifications
        senderName={overlay.email.senderName}
        supportEmail={overlay.email.supportEmail}
        initialTemplates={templates}
        initialEvents={events}
        initialDelivery={delivery.rows.map((row) => ({
          id: row.id,
          recipient: row.recipient,
          title: row.title,
          status: row.status,
          attemptCount: row.attemptCount,
          lastError: row.lastError,
          createdAt: row.createdAt.toISOString(),
          updatedAt: row.updatedAt.toISOString(),
          retryable: row.retryable,
        }))}
      />
      <Pagination
        page={delivery.page}
        pageSize={delivery.pageSize}
        total={delivery.total}
        noun={{ one: "email", many: "emails" }}
        hrefFor={(page) => buildHref(PATH, { status, page })}
      />
    </RoleShell>
  )
}
