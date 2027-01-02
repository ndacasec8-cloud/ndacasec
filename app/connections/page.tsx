import { requirePageSession } from "@/server/auth/page-guards"
import { listOwnConnections } from "@/server/services/alumni-connect"
import { Avatar } from "@/ui/avatar"
import { Button } from "@/ui/button"
import { textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"
import { ConnectionActions } from "@/ui/connection-actions"

export default async function ConnectionsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePageSession()
  if (session.account.role !== "student" && session.account.role !== "alumni") {
    return (
      <RoleShell title="My connections">
        <p>Connections are available to students and alumni.</p>
      </RoleShell>
    )
  }
  const params = await searchParams
  const tab = textParam(params, "tab") ?? "connected"
  const lists = await listOwnConnections(session.account)
  const rows = tab === "pending" ? lists.pending : tab === "received" ? lists.received : lists.connected
  return (
    <RoleShell title="My connections" description="Pending requests, received requests, and accepted connections.">
      <div className="mb-6 flex flex-wrap gap-2">
        <Button href="/connections?tab=pending" variant={tab === "pending" ? "primary" : "secondary"}>
          Pending
        </Button>
        <Button href="/connections?tab=received" variant={tab === "received" ? "primary" : "secondary"}>
          Received
        </Button>
        <Button href="/connections?tab=connected" variant={tab === "connected" ? "primary" : "secondary"}>
          Connected
        </Button>
      </div>
      {rows.length === 0 ? (
        <p className="type-help">No connections in this list.</p>
      ) : (
        <div className="space-y-4">
          {rows.map((row) => {
            const otherName = row.requesterAccountId === session.account.id ? row.addresseeName : row.requesterName
            const otherId = row.requesterAccountId === session.account.id ? row.addresseeAccountId : row.requesterAccountId
            return (
              <article key={row.id} className="rounded-[var(--radius)] border border-[var(--color-border)] p-4">
                <div className="flex items-center gap-3">
                  <Avatar accountId={otherId} name={otherName} size={40} ready />
                  <p className="font-semibold">{otherName}</p>
                </div>
                {row.message ? <p className="type-help">{row.message}</p> : null}
                <ConnectionActions
                  connectionId={row.id}
                  otherAccountId={otherId}
                  status={row.status}
                  canRespond={tab === "received"}
                  canCancel={tab === "pending"}
                />
              </article>
            )
          })}
        </div>
      )}
    </RoleShell>
  )
}
