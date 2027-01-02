import { getLivePages } from "@/server/config/school"
import { PublicShell } from "@/ui/public-shell"

export default async function FaqPage() {
  const pages = await getLivePages()
  return (
    <PublicShell banner={pages.banners.faq}>
      <p className="max-w-3xl text-lg text-[var(--color-muted-foreground)]">{pages.faqIntro}</p>
      <div className="mt-8 space-y-4">
        {pages.faqItems.map((item) => (
          <article key={item.question} className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 shadow-sm">
            <h2 className="text-xl font-bold">{item.question}</h2>
            <p className="mt-2 text-[var(--color-muted-foreground)]">{item.answer}</p>
          </article>
        ))}
      </div>
    </PublicShell>
  )
}
