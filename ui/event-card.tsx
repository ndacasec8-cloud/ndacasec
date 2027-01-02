import Link from "next/link"
import { CalendarDays, MapPin } from "lucide-react"
import { formatDateTime } from "@/ui/format"

export const EventCard = ({
  id,
  title,
  startsAt,
  location,
  organiser,
  recordingUrl,
  past = false,
  coverImageId,
}: {
  id: string
  title: string
  startsAt: Date | string
  location: string
  organiser?: string
  recordingUrl?: string | null
  past?: boolean
  coverImageId?: string | null
}) => (
  <article className="overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-sm">
    {coverImageId ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`/api/event-images/${coverImageId}/480`} alt="" loading="lazy" className="h-40 w-full object-cover" />
    ) : (
      <div className="flex h-24 items-center justify-center bg-[var(--color-muted)] text-sm text-[var(--color-muted-foreground)]">
        Event
      </div>
    )}
    <div className="p-6">
    <h3 className="text-xl font-bold">
      <Link href={`/events/${id}`} className="hover:underline">
        {title}
      </Link>
    </h3>
    <p className="mt-3 flex flex-wrap items-center gap-3 type-help">
      <span className="inline-flex items-center gap-1">
        <CalendarDays size={14} aria-hidden="true" />
        {formatDateTime(startsAt)}
      </span>
      <span className="inline-flex items-center gap-1">
        <MapPin size={14} aria-hidden="true" />
        {location}
      </span>
    </p>
    {organiser ? <p className="mt-2 text-sm font-semibold text-[var(--color-primary)]">{organiser}</p> : null}
    {past && recordingUrl ? (
      <a className="mt-3 inline-flex min-h-11 items-center font-semibold text-[var(--color-primary)]" href={recordingUrl}>
        Watch recording
      </a>
    ) : null}
    </div>
  </article>
)
