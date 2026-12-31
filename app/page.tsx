import { getHomeContent, getSchoolConfig } from "@/server/config/school"
import { Button } from "@/ui/button"
import { PublicShell } from "@/ui/public-shell"

export default function HomePage() {
  const school = getSchoolConfig()
  const home = getHomeContent()

  return (
    <PublicShell>
      <section className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-center">
        <div className="space-y-5">
          <p className="text-sm font-semibold uppercase tracking-wide text-[var(--color-secondary)]">
            {home.heroEyebrow}
          </p>
          <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold leading-tight md:text-5xl">
            {home.heroTitle}
          </h1>
          <p className="max-w-2xl text-lg">{home.heroBody}</p>
          <div className="flex flex-wrap gap-3">
            <Button href={home.primaryCta.href}>{home.primaryCta.label}</Button>
            <Button href={home.secondaryCta.href} variant="secondary">
              {home.secondaryCta.label}
            </Button>
          </div>
        </div>
        <aside className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-6">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold">
            {school.centreName}
          </h2>
          <p className="mt-3">
            Sign in to manage applications, appointments, and your career profile.
          </p>
        </aside>
      </section>
      <section className="mt-12 grid gap-4 md:grid-cols-3">
        {home.roleCards.map((card) => (
          <article
            key={card.title}
            className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-5"
          >
            <h2 className="text-xl font-semibold">{card.title}</h2>
            <p className="mt-2">{card.body}</p>
            <div className="mt-4">
              <Button href={card.href} variant="secondary">
                Continue
              </Button>
            </div>
          </article>
        ))}
      </section>
    </PublicShell>
  )
}
