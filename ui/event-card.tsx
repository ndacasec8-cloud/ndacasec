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
}: {
  id: string
  title: string
  startsAt: Date | string
  location: string
  organiser?: string
  recordingUrl?: string | null
  past?: boolean
}) => (
  <article className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 shadow-sm">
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
  </article>
)
