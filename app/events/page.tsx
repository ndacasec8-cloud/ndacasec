import { getPortalSession } from "@/server/auth/session"
import { listAnnouncements, listPublicEvents } from "@/server/services/content"
import { coverImagesForEvents } from "@/server/services/media-images"
import { AnnouncementsPanel } from "@/ui/announcements-panel"
import { EventCard } from "@/ui/event-card"
import { PublicShell } from "@/ui/public-shell"

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>
}) {
  const params = await searchParams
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
  const announcements = await listAnnouncements(session ? session.account.role : "public")
  const covers = await coverImagesForEvents([...upcoming, ...past].map((event) => event.id))
  const categories = [...new Set([...upcoming, ...past].map((event) => event.categorySlug).filter(Boolean))] as string[]
  const match = (slug: string | null) => !params.category || slug === params.category
  return (
    <PublicShell banner={{ title: "Events", crumb: "Events" }}>
      <p className="max-w-3xl text-lg text-[var(--color-muted-foreground)]">
        Browse upcoming career events and review recordings from past sessions.
      </p>
      <div className="mt-6">
        <AnnouncementsPanel
          userKey={session?.account.id ?? "guest"}
          items={announcements.map((item) => ({
            id: item.id,
            title: item.title,
            body: item.body,
            createdAt: item.createdAt.toISOString(),
            href: item.linkUrl,
          }))}
        />
      </div>
      {categories.length > 0 ? (
        <form className="mt-6 flex flex-wrap gap-3">
          <label className="sr-only" htmlFor="category">
            Category
          </label>
          <select id="category" name="category" defaultValue={params.category ?? ""} className="min-h-11 rounded border border-[var(--color-border)] px-3">
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          <button className="min-h-11 rounded bg-[var(--color-primary)] px-4 font-semibold text-white">Filter</button>
        </form>
      ) : null}
      <section className="mt-10">
        <h2 className="text-2xl font-semibold">Upcoming</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {upcoming.filter((event) => match(event.categorySlug)).length === 0 ? (
            <p className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-12 text-center text-[var(--color-muted-foreground)] md:col-span-2">
              No upcoming events scheduled.
            </p>
          ) : (
            upcoming
              .filter((event) => match(event.categorySlug))
              .map((event) => (
                <EventCard
                  key={event.id}
                  id={event.id}
                  title={event.title}
                  startsAt={event.startsAt}
                  location={event.location}
                  organiser={event.organiser}
                  coverImageId={covers.get(event.id)}
                />
              ))
          )}
        </div>
      </section>
      <section className="mt-10">
        <h2 className="text-2xl font-semibold">Past events</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {past.filter((event) => match(event.categorySlug)).length === 0 ? (
            <p className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-12 text-center text-[var(--color-muted-foreground)] md:col-span-2">
              No past events to show.
            </p>
          ) : (
            past
              .filter((event) => match(event.categorySlug))
              .map((event) => (
                <EventCard
                  key={event.id}
                  id={event.id}
                  title={event.title}
                  startsAt={event.startsAt}
                  location={event.location}
                  organiser={event.organiser}
                  recordingUrl={event.recordingUrl}
                  coverImageId={covers.get(event.id)}
                  past
                />
              ))
          )}
        </div>
      </section>
    </PublicShell>
  )
}
