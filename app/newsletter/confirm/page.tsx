import { PublicShell } from "@/ui/public-shell"
import { NewsletterConfirm } from "@/ui/newsletter-confirm"

export default async function NewsletterConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const { token } = await searchParams
  return (
    <PublicShell>
      <NewsletterConfirm token={token ?? ""} />
    </PublicShell>
  )
}
