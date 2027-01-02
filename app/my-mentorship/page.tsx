import { requirePageSession } from "@/server/auth/page-guards"
import { listMyMentorship } from "@/server/services/mentorship"
import { Button } from "@/ui/button"
import { MentorshipActions } from "@/ui/mentorship-actions"
import { textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"

export default async function MyMentorshipPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePageSession()
  const tab = textParam(await searchParams, "tab") ?? "active"
  const lists = await listMyMentorship(session.account)
  const rows = tab === "pending" ? lists.pending : tab === "received" ? lists.received : lists.active
  return (
    <RoleShell title="My mentorship" description="Requests you sent, requests you received, and active pairs.">
      <div className="mb-6 flex flex-wrap gap-2">
        <Button href="/my-mentorship?tab=pending" variant={tab === "pending" ? "primary" : "secondary"}>Pending</Button>
        <Button href="/my-mentorship?tab=received" variant={tab === "received" ? "primary" : "secondary"}>Received</Button>
        <Button href="/my-mentorship?tab=active" variant={tab === "active" ? "primary" : "secondary"}>Active</Button>
      </div>
      {rows.length === 0 ? <p className="type-help">Nothing in this list.</p> : null}
      <div className="space-y-4">
        {rows.map((row) => (
          <article key={row.id} className="rounded-[var(--radius)] border border-[var(--color-border)] p-4">
            <p className="font-semibold">{row.mentorAccountId === session.account.id ? row.requesterName : row.mentorName}</p>
            {row.goal ? <p className="text-sm">Goal: {row.goal}</p> : null}
            <p className="type-help">{row.message}</p>
            {row.decisionNote ? <p className="text-sm">Note: {row.decisionNote}</p> : null}
            <MentorshipActions requestId={row.id} canRespond={tab === "received"} canCancel={tab === "pending"} />
          </article>
        ))}
      </div>
    </RoleShell>
  )
}
