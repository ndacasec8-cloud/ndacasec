import { getLivePages } from "@/server/config/school"
import { PublicShell } from "@/ui/public-shell"

export default async function PrivacyPage() {
  const pages = await getLivePages()
  return (
    <PublicShell banner={pages.banners.privacy}>
      <p className="max-w-3xl text-lg text-[var(--color-muted-foreground)]">{pages.privacyBody}</p>
    </PublicShell>
  )
}
