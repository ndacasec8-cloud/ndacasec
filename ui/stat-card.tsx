import type { ReactNode } from "react"
import Link from "next/link"
import { ChevronRight } from "lucide-react"

export const StatCard = ({
  label,
  value,
  icon,
  href,
}: {
  label: string
  value: number | string
  icon: ReactNode
  href?: string
}) => {
  const content = (
    <>
      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded bg-[var(--color-navy)]/10 text-[var(--color-navy)]">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="type-value text-lg leading-none">{value}</p>
        <p className="type-help mt-1 leading-tight">{label}</p>
      </div>
      {href ? <ChevronRight size={18} className="flex-shrink-0 self-center text-[var(--color-muted-foreground)]" aria-hidden="true" /> : null}
    </>
  )
  const classes = "flex items-start gap-3 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-3"
  return href ? (
    <Link href={href} className={`${classes} transition-colors duration-200 hover:border-[var(--color-primary)] hover:bg-[var(--color-muted)]`}>
      {content}
    </Link>
  ) : (
    <div className={classes}>{content}</div>
  )
}
