import Link from "next/link"
import { StatusBadge } from "@/ui/status-badge"

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "?"

export const PersonCell = ({
  href,
  name,
  detail,
  badge,
}: {
  href?: string
  name: string
  detail?: string | null
  badge?: { status: string; label?: string }
}) => {
  const content = (
    <>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-muted)] text-xs font-semibold text-[var(--color-heading)]" aria-hidden="true">
        {initials(name)}
      </span>
      <span className="min-w-0">
        <span className={`block font-semibold ${href ? "text-[var(--color-primary)]" : "text-[var(--color-heading)]"}`}>{name}</span>
        {detail ? <span className="type-help mt-0.5 block [overflow-wrap:anywhere]">{detail}</span> : null}
        {badge ? (
          <span className="mt-1 inline-flex">
            <StatusBadge status={badge.status} label={badge.label} />
          </span>
        ) : null}
      </span>
    </>
  )
  return href ? (
    <Link href={href} className="inline-flex min-h-11 items-center gap-2.5">
      {content}
    </Link>
  ) : (
    <div className="inline-flex min-h-11 items-center gap-2.5">{content}</div>
  )
}
