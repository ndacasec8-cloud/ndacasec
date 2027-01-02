import Link from "next/link"
import { getRunLasContent } from "@/server/config/school"
import { PublicShell } from "@/ui/public-shell"

export default function RunLasPage() {
  const content = getRunLasContent()
  return (
    <PublicShell banner={{ title: content.title, crumb: "RUN-LAS" }}>
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--color-primary)]">{content.eyebrow}</p>
      <h2 className="mt-2 text-4xl font-black">{content.subtitle}</h2>
      <p className="mt-4 max-w-3xl text-lg text-[var(--color-muted-foreground)]">{content.body}</p>
      <Link
        href="/login"
        className="mt-8 inline-flex min-h-11 items-center rounded-lg bg-[var(--color-primary)] px-6 font-bold text-white"
      >
        {content.cta}
      </Link>
    </PublicShell>
  )
}
