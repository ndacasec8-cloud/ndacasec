import Image from "next/image"
import Link from "next/link"
import { BookOpen, Briefcase, CalendarDays, CheckCircle, FileText, MessageSquare, Monitor, Users } from "lucide-react"
import { getPortalSession } from "@/server/auth/session"
import { getLiveHomeContent } from "@/server/config/school"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { listAnnouncements, listPublicEvents } from "@/server/services/content"
import { listPublicOpportunities } from "@/server/services/opportunities"
import { getSetting } from "@/server/services/settings"
import { AnnouncementsPanel } from "@/ui/announcements-panel"
import { EventCard } from "@/ui/event-card"
import { formatDate } from "@/ui/format"
import { GuestBookingForm } from "@/ui/guest-booking-form"
import { JobCard } from "@/ui/job-card"
import { PublicShell } from "@/ui/public-shell"

const featureIcons = {
  users: Users,
  monitor: Monitor,
  check: CheckCircle,
  book: BookOpen,
  briefcase: Briefcase,
  file: FileText,
  messages: MessageSquare,
  calendar: CalendarDays,
} as const

export default async function HomePage() {
  const session = await getPortalSession().catch(() => null)
  const school = await getLiveSchoolConfig()
  const home = await getLiveHomeContent()
  const hidden = new Set(home.hiddenSections)
  const sections = home.sectionOrder.filter((section) => !hidden.has(section))
  const [opportunities, events, announcements, guestEnabled] = await Promise.all([
    listPublicOpportunities({ page: 1, pageSize: 5 }).catch(() => ({ rows: [] })),
    listPublicEvents().catch(() => ({ upcoming: [], past: [] })),
    listAnnouncements("public").catch(() => []),
    getSetting("guestCounsellingEnabled").catch(() => false),
  ])
  return (
    <PublicShell wide>
      {sections.includes("hero") ? (
      <section className="relative h-[400px] overflow-hidden md:h-[500px]">
        {home.slides.map((slide, index) => (
          <div
            key={slide.title}
            className={`absolute inset-0 overflow-hidden ${index === 0 ? "hero-slide-1" : ""} ${index === 1 ? "hero-slide-2 opacity-0" : ""} ${index === 2 ? "hero-slide-3 opacity-0" : ""}`}
          >
            <div
              className="hero-zoom absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url('${slide.image}')` }}
            />
            <div className="absolute inset-0 bg-[var(--color-primary)]/70" />
            <div className={`relative mx-auto flex h-full max-w-7xl flex-col justify-center px-6 text-white ${index === 0 ? "hero-copy-1" : ""} ${index === 1 ? "hero-copy-2" : ""} ${index === 2 ? "hero-copy-3" : ""}`}>
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em]">{slide.eyebrow}</p>
              <h1 className="text-3xl font-black leading-tight text-white md:text-5xl">{slide.title}</h1>
              <h2 className="mb-4 text-xl font-bold text-white md:text-3xl">{slide.subtitle}</h2>
              <p className="mb-6 max-w-2xl text-sm leading-relaxed text-white md:text-base">{slide.body}</p>
              <div className="flex flex-wrap gap-3">
                <Link href={slide.primary.href} className="inline-flex min-h-11 items-center rounded-md bg-[var(--color-card)] px-7 font-bold text-[var(--color-primary)]">
                  {slide.primary.label}
                </Link>
                <Link href={slide.secondary.href} className="inline-flex min-h-11 items-center rounded-md border-2 border-white px-7 font-bold text-white">
                  {slide.secondary.label}
                </Link>
              </div>
            </div>
          </div>
        ))}
        <div className="absolute right-0 bottom-8 left-0 z-10 flex justify-center gap-2" aria-hidden="true">
          <span className="h-2 w-2 rounded-full bg-[var(--color-card)]" />
          <span className="h-2 w-2 rounded-full bg-[var(--color-card)]/40" />
          <span className="h-2 w-2 rounded-full bg-[var(--color-card)]/40" />
        </div>
      </section>
      ) : null}

      <div className="mx-auto max-w-7xl px-6 pt-8">
        <AnnouncementsPanel
          userKey="guest"
          items={announcements.map((item) => ({
            id: item.id,
            title: item.title,
            body: item.body,
            createdAt: item.createdAt.toISOString(),
            href: item.linkUrl,
          }))}
        />
      </div>

      {sections.includes("features") ? (
      <section className="bg-[var(--color-muted)] py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-12 text-center">
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-[var(--color-heading)]">{home.featuresEyebrow}</p>
            <h2 className="text-4xl font-black">{home.featuresTitle}</h2>
            <div className="mx-auto mt-6 h-1.5 w-24 rounded-full bg-[var(--color-primary)]" />
          </div>
          <div className="grid gap-8 md:grid-cols-4">
            {home.features.map((feature, index) => {
              const Icon = featureIcons[(feature.icon ?? "") as keyof typeof featureIcons] ?? Users
              return (
                <article key={feature.title} className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-8 text-center shadow-sm">
                  <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                    <Icon size={32} aria-hidden="true" />
                  </div>
                  <h3 className="mb-3 text-xl font-black">{feature.title}</h3>
                  <p className="text-base leading-relaxed text-[var(--color-muted-foreground)]">{feature.body}</p>
                </article>
              )
            })}
          </div>
        </div>
      </section>
      ) : null}

      {sections.includes("about") ? (
      <section className="bg-[var(--color-card)] py-20">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-12 px-6 lg:flex-row">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl shadow-2xl lg:w-1/2">
            <Image src={home.aboutImage || "/images/hero-bg.jpg"} alt={home.buildingCaption || school.schoolName} fill className="object-cover" />
          </div>
          <div className="w-full space-y-8 lg:w-1/2">
            <div>
              <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-[var(--color-heading)]">{home.aboutEyebrow}</p>
              <h2 className="text-4xl font-black leading-tight">{home.aboutTitle}</h2>
            </div>
            <div className="border-l-4 border-[var(--color-primary)] pl-6">
              <h3 className="mb-3 text-xl font-black">{home.visionTitle}</h3>
              <p className="text-lg leading-relaxed text-[var(--color-muted-foreground)]">{home.vision}</p>
            </div>
            <div className="border-l-4 border-[var(--color-primary)] pl-6">
              <h3 className="mb-3 text-xl font-black">{home.missionTitle}</h3>
              <p className="text-lg leading-relaxed text-[var(--color-muted-foreground)]">{home.mission}</p>
            </div>
            <Link href="/about" className="inline-flex min-h-11 items-center rounded-lg bg-[var(--color-primary)] px-8 font-bold text-white">
              Read More
            </Link>
          </div>
        </div>
      </section>
      ) : null}

      {sections.includes("opportunities") ? (
      <section className="bg-[var(--color-muted)] py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-10 flex items-end justify-between gap-4">
            <div>
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[var(--color-heading)]">{home.opportunitiesEyebrow}</p>
              <h2 className="text-4xl font-black">{home.opportunitiesTitle}</h2>
            </div>
            <Link href="/opportunities" className="font-bold text-[var(--color-link)]">View All Opportunities</Link>
          </div>
          <div className="space-y-4">
            {opportunities.rows.length === 0 ? (
              <p className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-12 text-center text-[var(--color-muted-foreground)]">No active opportunities found at the moment.</p>
            ) : (
              opportunities.rows.map((row) => (
                <JobCard
                  key={row.id}
                  id={row.id}
                  href={`/opportunities/${row.id}`}
                  title={row.title}
                  organisation={row.organisationName ?? "Centre listing"}
                  location={row.location}
                  deadline={formatDate(row.deadline)}
                  type={row.listingType}
                  description={row.description}
                  eligibility={row.eligibility as Record<string, unknown>}
                  imageReady={row.imageStatus === "ready"}
                  signedIn={Boolean(session)}
                  externalApplyUrl={row.externalApplyUrl}
                />
              ))
            )}
          </div>
        </div>
      </section>
      ) : null}

      {sections.includes("events") ? (
      <section className="bg-[var(--color-card)] py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-10 flex items-end justify-between">
            <div>
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[var(--color-heading)]">{home.eventsEyebrow}</p>
              <h2 className="text-4xl font-black">{home.eventsTitle}</h2>
            </div>
            <Link href="/events" className="font-bold text-[var(--color-link)]">View All Events</Link>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {events.upcoming.length === 0 ? (
              <p className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-12 text-center text-[var(--color-muted-foreground)] md:col-span-3">No upcoming events scheduled.</p>
            ) : (
              events.upcoming.slice(0, 3).map((event) => (
                <EventCard
                  key={event.id}
                  id={event.id}
                  title={event.title}
                  startsAt={event.startsAt}
                  location={event.location}
                  organiser={event.organiser}
                />
              ))
            )}
          </div>
        </div>
      </section>
      ) : null}

      {sections.includes("testimonials") && home.testimonials.length > 0 ? (
      <section className="relative overflow-hidden bg-[var(--color-primary)] py-20 text-white">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-12 text-center">
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-white">{home.testimonialsEyebrow}</p>
            <h2 className="text-4xl font-black text-white">{home.testimonialsTitle}</h2>
          </div>
          <div className="grid gap-8 lg:grid-cols-3">
            {home.testimonials.map((item) => (
              <article key={item.author} className="rounded-3xl bg-[var(--color-card)] p-8 shadow-2xl">
                <p className="mb-8 text-lg italic leading-relaxed text-[var(--color-muted-foreground)]">&quot;{item.text}&quot;</p>
                <div className="flex items-center gap-4 border-t border-[var(--color-border)] pt-6">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--color-primary)] text-xl font-black text-white">
                    {item.initials}
                  </div>
                  <div>
                    <h3 className="font-black">{item.author}</h3>
                    <p className="text-sm font-bold uppercase tracking-wider text-[var(--color-primary)]">{item.dept}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
      ) : null}

      {sections.includes("booking") ? (
      <section className="bg-[var(--color-muted)] py-20">
        <div className="mx-auto max-w-3xl px-6 text-center">
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-[var(--color-heading)]">{home.bookingEyebrow}</p>
          <h2 className="text-4xl font-black">{home.bookingTitle}</h2>
          <p className="mt-4 text-lg text-[var(--color-muted-foreground)]">{home.bookingBody}</p>
          {guestEnabled ? (
            <div className="mt-8">
              <GuestBookingForm />
            </div>
          ) : (
            <Link href="/login" className="mt-8 inline-flex min-h-11 items-center rounded-lg bg-[var(--color-primary)] px-8 font-bold text-white">
              Login to book
            </Link>
          )}
        </div>
      </section>
      ) : null}
    </PublicShell>
  )
}
