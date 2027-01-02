import { requirePagePermission } from "@/server/auth/page-guards"
import { listDeliveryLog, listNotificationEvents } from "@/server/services/notifications"
import { listEmailTemplates } from "@/server/services/notification-templates"
import { getPublishedDocument } from "@/server/services/overlay"
import { AdminNotifications } from "@/ui/admin-notifications"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { Pagination } from "@/ui/pagination"
import { buildHref, pageParam, textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"

const PATH = "/admin/notifications"

export default async function AdminNotificationsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePagePermission("content.manage")
  const params = await searchParams
  const filters = {
    query: textParam(params, "query"),
    status: textParam(params, "status"),
    channel: textParam(params, "channel"),
    template: textParam(params, "template") ?? textParam(params, "query"),
    from: textParam(params, "from"),
    to: textParam(params, "to"),
  }
  const [overlay, delivery, templates, events] = await Promise.all([
    getPublishedDocument(),
    listDeliveryLog({
      actor: session.account,
      status: filters.status,
      channel: filters.channel,
      template: filters.template,
      from: filters.from,
      to: filters.to,
      page: pageParam(params),
    }),
    listEmailTemplates(),
    listNotificationEvents(),
  ])

  return (
    <RoleShell
      title="Notifications"
      description="Centre-wide notices and individual messages sent from the portal."
    >
      <FilterToolbar
        path={PATH}
        searchPlaceholder="Search delivery log..."
        searchKey="template"
        values={{
          template: filters.template,
          status: filters.status,
          channel: filters.channel,
          from: filters.from,
          to: filters.to,
        }}
        resultCount={delivery.total}
        resultLabel="records"
        fields={[
          {
            key: "status",
            label: "Status",
            type: "select",
            emptyLabel: "All",
            options: [
              { value: "pending", label: "Pending" },
              { value: "processing", label: "Processing" },
              { value: "completed", label: "Completed" },
              { value: "failed", label: "Failed" },
            ],
          },
          {
            key: "channel",
            label: "Channel",
            type: "select",
            emptyLabel: "All",
            options: [
              { value: "email", label: "Email" },
              { value: "portal", label: "Portal" },
            ],
          },
          {
            key: "template",
            label: "Template",
            type: "select",
            emptyLabel: "Any",
            options: templates.map((row) => ({ value: row.name, label: row.name })),
          },
          { key: "from", label: "From date", type: "date", emptyLabel: "Any" },
          { key: "to", label: "To date", type: "date", emptyLabel: "Any" },
        ]}
      />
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
        hrefFor={(page) => buildHref(PATH, { ...filters, page })}
      />
    </RoleShell>
  )
}
