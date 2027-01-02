import Link from "next/link"
import { Building2, Calendar, MapPin } from "lucide-react"

export const JobCard = ({
  href,
  title,
  organisation,
  location,
  deadline,
  type,
  salaryText,
}: {
  href: string
  title: string
  organisation: string
  location?: string | null
  deadline?: string | null
  type?: string | null
  salaryText?: string | null
}) => (
  <Link
    href={href}
    className="block rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 transition-all hover:border-[var(--color-primary)]/30 hover:shadow-lg"
  >
    <div className="flex items-start gap-4">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-primary)]/5 text-[var(--color-primary)]">
        <Building2 size={24} aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-base font-bold text-[var(--color-heading)]">{title}</h2>
        <p className="mb-2 truncate text-sm font-semibold text-[var(--color-primary)]">{organisation}</p>
        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-[var(--color-muted-foreground)]">
          {location ? (
            <span className="inline-flex items-center gap-1 rounded bg-[var(--color-muted)] px-2 py-1">
              <MapPin size={12} aria-hidden="true" /> {location}
            </span>
          ) : null}
          {type ? <span className="rounded bg-[var(--color-muted)] px-2 py-1">{type}</span> : null}
          {deadline ? (
            <span className="inline-flex items-center gap-1 text-[var(--color-muted-foreground)]">
              <Calendar size={12} aria-hidden="true" /> {deadline}
            </span>
          ) : null}
          {salaryText ? <span>{salaryText}</span> : null}
        </div>
      </div>
    </div>
  </Link>
)
