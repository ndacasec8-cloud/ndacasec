import Link from "next/link"
import { getAboutContent, getLiveHomeContent, getLivePages } from "@/server/config/school"
import { PublicShell } from "@/ui/public-shell"

export default async function AboutPage() {
  const about = getAboutContent()
  const pages = await getLivePages()
  const home = await getLiveHomeContent()
  const offerings = about.sections.filter((section) => section.title !== "Vision" && section.title !== "Mission")

  return (
    <PublicShell banner={pages.banners.about}>
      <section className="border-b border-[var(--color-border)] pb-12">
        <h2 className="mb-6 text-3xl font-bold">{pages.aboutWelcomeTitle}</h2>
        <p className="mb-6 max-w-4xl text-sm leading-7 text-[var(--color-muted-foreground)]">{pages.aboutIntro}</p>
        <p className="max-w-4xl text-sm leading-7 text-[var(--color-muted-foreground)]">{pages.aboutSupport}</p>
      </section>
      <section className="grid gap-12 border-b border-[var(--color-border)] py-12 lg:grid-cols-2">
        <div>
          <div className="mb-4 flex items-center gap-3">
            <div className="h-8 w-1 rounded bg-[var(--color-primary)]" />
            <h3 className="text-xl font-bold">{home.visionTitle}</h3>
          </div>
          <p className="text-sm leading-7 text-[var(--color-muted-foreground)]">{home.vision}</p>
        </div>
        <div>
          <div className="mb-4 flex items-center gap-3">
            <div className="h-8 w-1 rounded bg-[var(--color-primary)]" />
            <h3 className="text-xl font-bold">{home.missionTitle}</h3>
          </div>
          <p className="text-sm leading-7 text-[var(--color-muted-foreground)]">{home.mission}</p>
        </div>
      </section>
      {(pages.aboutTeam ?? []).length > 0 ? (
        <section className="border-b border-[var(--color-border)] py-12">
          <h2 className="mb-8 text-center text-3xl font-bold">Our Team</h2>
          <div className="grid gap-6 md:grid-cols-3">
            {(pages.aboutTeam ?? []).map((member) => (
              <article key={`${member.name}-${member.role}`} className="rounded-2xl border border-[var(--color-border)] p-6 text-center">
                {member.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={member.photo} alt="" className="mx-auto mb-4 h-24 w-24 rounded-full object-cover" />
                ) : null}
                <h3 className="font-semibold">{member.name}</h3>
                <p className="type-help">{member.role}</p>
              </article>
            ))}
          </div>
        </section>
      ) : null}
      <section className="py-12">
        <h2 className="mb-12 text-center text-3xl font-bold">What We Offer</h2>
        <div className="grid gap-8 lg:grid-cols-2">
          {offerings.map((offer) => (
            <article key={offer.title} className="flex gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                <span className="text-lg font-black">{offer.title.slice(0, 1)}</span>
              </div>
              <div>
                <h3 className="mb-2 text-base font-semibold">{offer.title}</h3>
                <p className="text-sm leading-6 text-[var(--color-muted-foreground)]">{offer.body}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="rounded-2xl bg-[var(--color-primary)] px-6 py-12 text-center text-white">
        <h2 className="mb-4 text-2xl font-bold text-white">Ready to Start Your Career Journey?</h2>
        <p className="mx-auto mb-8 max-w-2xl text-white">
          Explore opportunities, attend events, and connect with mentors to help you achieve your career goals.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link href="/opportunities" className="inline-flex min-h-11 items-center rounded bg-white px-6 font-semibold text-[var(--color-primary)]">
            Browse Opportunities
          </Link>
          <Link href="/events" className="inline-flex min-h-11 items-center rounded border border-white px-6 font-semibold text-white">
            Attend Events
          </Link>
        </div>
      </section>
    </PublicShell>
  )
}
