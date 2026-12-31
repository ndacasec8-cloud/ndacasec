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
      <PublicShell>
        <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">Events</h1>
        <p className="mt-4">Events are not available.</p>
      </PublicShell>
    )
  }
  const announcements = await listAnnouncements()
  return (
    <PublicShell>
      <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">Events</h1>
      <p className="mt-4 max-w-3xl text-lg">
        This release lists events without registration, waitlist, or check-in.
      </p>
      {announcements.length ? (
        <section className="mt-6">
          <h2 className="text-2xl font-semibold">Announcements</h2>
          <ul className="mt-3 space-y-2">
            {announcements.map((item) => (
              <li key={item.id}>
                <strong>{item.title}</strong> — {item.body}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <h2 className="mt-8 text-2xl font-semibold">Upcoming</h2>
      <ul className="mt-3 space-y-3">
        {upcoming.map((event) => (
          <li key={event.id} className="rounded-[var(--radius)] border border-[var(--color-border)] p-4">
            <p className="font-semibold">{event.title}</p>
            <p>
              {event.startsAt.toISOString()} · {event.location} · {event.organiser}
            </p>
            <p className="mt-2">{event.description}</p>
          </li>
        ))}
      </ul>
      <h2 className="mt-8 text-2xl font-semibold">Past events</h2>
      <ul className="mt-3 space-y-3">
        {past.map((event) => (
          <li key={event.id} className="rounded-[var(--radius)] border border-[var(--color-border)] p-4">
            <p className="font-semibold">{event.title}</p>
            {event.summary ? <p className="mt-2">{event.summary}</p> : null}
            {event.recordingUrl ? (
              <a className="underline" href={event.recordingUrl}>
                Recording
              </a>
            ) : null}
          </li>
        ))}
      </ul>
    </PublicShell>
  )
}
