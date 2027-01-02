import { notFound } from "next/navigation"
import { getPublicEvent } from "@/server/services/content"
import { listEventImages } from "@/server/services/media-images"
import { EventGallery } from "@/ui/event-gallery"
import { Button } from "@/ui/button"
import { formatDateTime } from "@/ui/format"
import { PublicShell } from "@/ui/public-shell"
import { StatusBadge } from "@/ui/status-badge"

const icsStamp = (value: Date) => value.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z")

export default async function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const event = await getPublicEvent(id)
  if (!event) notFound()
  const images = (await listEventImages(event.id)).filter((row) => row.status === "ready")
  const end = event.endsAt ?? new Date(event.startsAt.getTime() + 60 * 60 * 1000)
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "BEGIN:VEVENT",
    `DTSTART:${icsStamp(event.startsAt)}`,
    `DTEND:${icsStamp(end)}`,
    `SUMMARY:${event.title}`,
    `LOCATION:${event.location}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\n")
  return (
    <PublicShell banner={{ title: event.title, crumb: "Events" }}>
      <EventGallery images={images.map((row) => ({ id: row.id, alt: row.alt }))} />
      <StatusBadge status={event.status} />
      <p className="mt-4">{formatDateTime(event.startsAt)}{event.endsAt ? ` – ${formatDateTime(event.endsAt)}` : ""}</p>
      <p className="mt-2">{event.mode === "online" ? "Online" : "In person"} · {event.location}</p>
      <p className="mt-2 font-semibold text-[var(--color-primary)]">{event.organiser}</p>
      {event.categorySlug ? <p className="mt-2 type-help">{event.categorySlug}</p> : null}
      <p className="mt-4">{event.description}</p>
      {event.summary ? <p className="mt-4">{event.summary}</p> : null}
      <div className="mt-6 flex flex-wrap gap-3">
        <a
          className="ui-button ui-button-secondary"
          href={`data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`}
          download={`${event.title}.ics`}
        >
          Add to calendar
        </a>
        {event.meetingOrRegistrationUrl ? (
          <Button href={event.meetingOrRegistrationUrl} variant="secondary">
            Open link
          </Button>
        ) : null}
        {event.recordingUrl ? (
          <Button href={event.recordingUrl}>Watch recording</Button>
        ) : null}
      </div>
    </PublicShell>
  )
}
