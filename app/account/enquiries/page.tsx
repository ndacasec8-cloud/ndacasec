import { requirePageSession } from "@/server/auth/page-guards"
import { listOwnEnquiries } from "@/server/services/enquiries"
import { MyEnquiries } from "@/ui/my-enquiries"
import { RoleShell } from "@/ui/role-shell"

export default async function MyEnquiriesPage() {
  const session = await requirePageSession()
  const rows = await listOwnEnquiries(session.account)
  return (
    <RoleShell title="My enquiries" description="Replies from the centre and your follow-up messages.">
      <MyEnquiries
        initialRows={rows.map((row) => ({
          id: row.id,
          subject: row.subject,
          status: row.status,
          createdAt: row.createdAt.toISOString(),
          messages: row.messages.map((message) => ({
            id: message.id,
            body: message.body,
            createdAt: message.createdAt.toISOString(),
          })),
        }))}
      />
    </RoleShell>
  )
}
