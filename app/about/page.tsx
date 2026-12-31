import { getAboutContent } from "@/server/config/school"
import { PublicShell } from "@/ui/public-shell"

export default function AboutPage() {
  const about = getAboutContent()

  return (
    <PublicShell>
      <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">
        {about.title}
      </h1>
      <p className="mt-4 max-w-3xl text-lg">{about.intro}</p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {about.sections.map((section) => (
          <section
            key={section.title}
            className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-5"
          >
            <h2 className="text-xl font-semibold">{section.title}</h2>
            <p className="mt-2">{section.body}</p>
          </section>
        ))}
      </div>
    </PublicShell>
  )
}
