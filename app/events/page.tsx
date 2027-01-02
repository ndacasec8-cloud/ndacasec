import { CalendarDays, MapPin } from "lucide-react"
import { getPortalSession } from "@/server/auth/session"
import { listAnnouncements, listPublicEvents } from "@/server/services/content"
import { PublicShell } from "@/ui/public-shell"

export default async function EventsPage() {
  let upcoming: Awaited<ReturnType<typeof listPublicEvents>>["upcoming"] = []
  let past: Awaited<ReturnType<typeof listPublicEvents>>["past"] = []
  try {
    const listed = await listPublicEvents()
    upcoming = listed.upcoming
    past = listed.past
  } catch {
    return (
      <PublicShell banner={{ title: "Events", crumb: "Events" }}>
        <p className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-12 text-center text-[var(--color-muted-foreground)]">
          Events are not available.
        </p>
      </PublicShell>
    )
  }
  const session = await getPortalSession()
  const announcements = await listAnnouncements(session?.account.role)
  return (
    <PublicShell banner={{ title: "Events", crumb: "Events" }}>
      <p className="max-w-3xl text-lg text-[var(--color-muted-foreground)]">
        Browse upcoming career events and review recordings from past sessions.
      </p>
      {announcements.length ? (
        <section className="mt-8">
          <h2 className="text-2xl font-semibold">Announcements</h2>
          <div className="mt-4 grid gap-4">
            {announcements.map((item) => (
              <article key={item.id} className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-sm">
                <h3 className="font-bold">{item.title}</h3>
                <p className="mt-2 text-[var(--color-muted-foreground)]">{item.body}</p>
              </article>
            ))}
          </div>
        </section>
      ) : null}
      <section className="mt-10">
        <h2 className="text-2xl font-semibold">Upcoming</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {upcoming.length === 0 ? (
            <p className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-12 text-center text-[var(--color-muted-foreground)] md:col-span-2">
              No upcoming events scheduled.
            </p>
          ) : (
            upcoming.map((event) => (
              <article key={event.id} className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 shadow-sm">
                <h3 className="text-xl font-bold">{event.title}</h3>
                <p className="mt-3 flex flex-wrap items-center gap-3 type-help">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays size={14} aria-hidden="true" />
                    {event.startsAt.toISOString().slice(0, 10)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={14} aria-hidden="true" />
                    {event.location}
                  </span>
                </p>
                <p className="mt-2 text-sm font-semibold text-[var(--color-primary)]">{event.organiser}</p>
                <p className="mt-3 text-[var(--color-muted-foreground)]">{event.description}</p>
              </article>
            ))
          )}
        </div>
      </section>
      <section className="mt-10">
        <h2 className="text-2xl font-semibold">Past events</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {past.length === 0 ? (
            <p className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-12 text-center text-[var(--color-muted-foreground)] md:col-span-2">
              No past events to show.
            </p>
          ) : (
            past.map((event) => (
              <article key={event.id} className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 shadow-sm">
                <h3 className="text-xl font-bold">{event.title}</h3>
                {event.summary ? <p className="mt-2 text-[var(--color-muted-foreground)]">{event.summary}</p> : null}
                {event.recordingUrl ? (
                  <a className="mt-3 inline-flex min-h-11 items-center font-semibold text-[var(--color-primary)]" href={event.recordingUrl}>
                    Recording
                  </a>
                ) : null}
              </article>
            ))
          )}
        </div>
      </section>
    </PublicShell>
  )
}
