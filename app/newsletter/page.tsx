import { listNewsletterIssues } from "@/server/services/newsletter"
import { NewsletterArchive } from "@/ui/newsletter-archive"
import { PublicShell } from "@/ui/public-shell"

export default async function NewsletterArchivePage() {
  const issues = await listNewsletterIssues()
  return (
    <PublicShell banner={{ title: "Newsletter", crumb: "Newsletter" }}>
      <NewsletterArchive issues={issues} />
    </PublicShell>
  )
}
