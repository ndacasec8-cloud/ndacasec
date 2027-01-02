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
        <p className="text-2xl font-bold leading-none text-gray-900">{value}</p>
        <p className="mt-1 text-sm leading-tight text-gray-600">{label}</p>
      </div>
      {href ? <ChevronRight size={18} className="flex-shrink-0 self-center text-gray-500" aria-hidden="true" /> : null}
    </>
  )
  const classes = "flex items-start gap-4 rounded border border-gray-200 bg-white p-4"
  return href ? (
    <Link href={href} className={`${classes} transition-colors duration-200 hover:border-[var(--color-primary)] hover:bg-gray-50`}>
      {content}
    </Link>
  ) : (
    <div className={classes}>{content}</div>
  )
}
