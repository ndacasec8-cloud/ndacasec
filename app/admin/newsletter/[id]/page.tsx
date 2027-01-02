import { notFound } from "next/navigation"
import { requirePagePermission } from "@/server/auth/page-guards"
import { getNewsletterIssue } from "@/server/services/newsletter"
import { NewsletterComposer } from "@/ui/newsletter-composer"
import { BackLink } from "@/ui/page-intro"
import { RoleShell } from "@/ui/role-shell"

export default async function AdminNewsletterDraftPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePagePermission("content.manage")
  const { id } = await params
  let issue: Awaited<ReturnType<typeof getNewsletterIssue>>
  try {
    issue = await getNewsletterIssue(session.account, id)
  } catch {
    notFound()
  }
  if (issue.status !== "draft") notFound()
  return (
    <RoleShell title="Edit newsletter draft" description="Save, preview, test-send, or send this draft.">
      <BackLink href="/admin/newsletter">All newsletter issues</BackLink>
      <NewsletterComposer issueId={issue.id} initialSubject={issue.subject} initialBody={issue.body} />
    </RoleShell>
  )
}
