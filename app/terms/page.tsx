import { getLivePages } from "@/server/config/school"
import { PublicShell } from "@/ui/public-shell"

export default async function TermsPage() {
  const pages = await getLivePages()
  return (
    <PublicShell banner={pages.banners.terms}>
      <p className="max-w-3xl text-lg text-gray-600">{pages.termsBody}</p>
    </PublicShell>
  )
}
