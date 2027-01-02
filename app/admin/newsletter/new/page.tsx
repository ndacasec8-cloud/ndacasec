import { requirePagePermission } from "@/server/auth/page-guards"
import { NewsletterComposer } from "@/ui/newsletter-composer"
import { RoleShell } from "@/ui/role-shell"

export default async function NewNewsletterPage() {
  await requirePagePermission("content.manage")
  return (
    <RoleShell title="Compose newsletter" description="Save a draft, preview it, test-send to yourself, then send.">
      <NewsletterComposer />
    </RoleShell>
  )
}
