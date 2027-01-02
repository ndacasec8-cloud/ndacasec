import Link from "next/link"
import { Check } from "lucide-react"
import { listingTypeLabel } from "@/ui/listing-types"
import { QuickApply } from "@/ui/quick-apply"

const ticksFor = (eligibility: Record<string, unknown> | null | undefined) => {
  const ticks: string[] = []
  if (!eligibility) return ticks
  if (Array.isArray(eligibility.levels) && eligibility.levels.length) ticks.push(`Levels: ${eligibility.levels.join(", ")}`)
  if (Array.isArray(eligibility.departments) && eligibility.departments.length) {
    ticks.push(`Departments: ${eligibility.departments.join(", ")}`)
  }
  if (Array.isArray(eligibility.faculties) && eligibility.faculties.length) {
    ticks.push(`Faculties: ${eligibility.faculties.join(", ")}`)
  }
  if (eligibility.graduationYear) ticks.push(`Graduates of ${eligibility.graduationYear}`)
  if (eligibility.minCgpa) ticks.push(`Minimum CGPA ${eligibility.minCgpa}`)
  return ticks
}

export const JobCard = ({
  href,
  id,
  title,
  organisation,
  location,
  deadline,
  type,
  description,
  eligibility,
  imageReady,
  signedIn = false,
  applied = false,
  externalApplyUrl,
  open = true,
}: {
  href: string
  id?: string
  title: string
  organisation: string
  location?: string | null
  deadline?: string | null
  type?: string | null
  description?: string | null
  eligibility?: Record<string, unknown> | null
  imageReady?: boolean
  signedIn?: boolean
  applied?: boolean
  externalApplyUrl?: string | null
  open?: boolean
}) => {
  const ticks = ticksFor(eligibility)
  const initial = (organisation || title).trim().charAt(0).toUpperCase() || "C"
  return (
    <article className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-5">
      <div className="flex items-start gap-4">
        {imageReady && id ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/opportunity-images/${id}/480`} alt="" loading="lazy" className="h-14 w-14 rounded-xl object-cover" />
        ) : (
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[var(--color-primary)] text-lg font-semibold text-white">
            {initial}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[var(--color-muted)] px-2 py-1 text-xs font-semibold text-[var(--color-heading)]">
              {listingTypeLabel(type)}
            </span>
            <span className="rounded-full bg-[var(--color-muted)] px-2 py-1 text-xs font-semibold">
              {open ? "Open" : "Closed"}
            </span>
          </div>
          <h2 className="mt-2 text-lg font-semibold text-[var(--color-heading)]">{title}</h2>
          <p className="text-sm font-medium text-[var(--color-primary)]">{organisation}</p>
          {location ? <p className="type-help">{location}</p> : null}
          {description ? <p className="mt-2 line-clamp-2 text-sm">{description}</p> : null}
          {ticks.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-2 text-xs">
              {ticks.slice(0, 2).map((tick) => (
                <li key={tick} className="inline-flex items-center gap-1">
                  <Check size={14} aria-hidden="true" /> {tick}
                </li>
              ))}
              {ticks.length > 2 ? <li>+{ticks.length - 2} more</li> : null}
            </ul>
          ) : null}
          {deadline ? <p className="mt-2 type-help">Closes {deadline}</p> : null}
          <div className="mt-4 flex flex-wrap gap-2">
            {id ? (
              <QuickApply
                opportunityId={id}
                signedIn={signedIn}
                applied={applied}
                externalApplyUrl={externalApplyUrl}
              />
            ) : null}
            {id ? (
              <a
                href={signedIn ? href : `/login?next=${encodeURIComponent(href)}`}
                className="ui-button ui-button-secondary"
              >
                Apply
              </a>
            ) : null}
            <Link href={href} className="ui-button ui-button-secondary">View Details</Link>
          </div>
        </div>
      </div>
    </article>
  )
}
