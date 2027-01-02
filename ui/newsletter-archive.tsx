import { formatDate } from "@/ui/format"
import { Markdown } from "@/ui/markdown"

export const NewsletterArchive = ({
  issues,
}: {
  issues: { id: string; subject: string; body: string; sentAt: Date | string | null }[]
}) => (
  <div className="space-y-6">
    {issues.length === 0 ? <p className="type-help">No newsletter issues have been sent yet.</p> : null}
    {issues.map((issue) => (
      <article key={issue.id} className="rounded-[var(--radius)] border border-[var(--color-border)] p-5">
        <h2 className="text-xl font-semibold">{issue.subject}</h2>
        {issue.sentAt ? <p className="type-help">{formatDate(issue.sentAt)}</p> : null}
        <div className="mt-3">
          <Markdown source={issue.body} />
        </div>
      </article>
    ))}
  </div>
)
