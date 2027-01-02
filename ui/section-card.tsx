import type { ReactNode } from "react"
import Link from "next/link"

export const SectionCard = ({
  title,
  href,
  action = "View all",
  children,
}: {
  title: string
  href?: string
  action?: string
  children: ReactNode
}) => (
  <section className="overflow-hidden rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)]">
    <div className="flex items-center justify-between min-h-12 gap-3 border-b border-[var(--color-border)] px-4 py-2">
      <h2 className="text-base font-semibold text-[var(--color-heading)]">{title}</h2>
      {href ? (
        <Link href={href} className="ui-button ui-button-secondary shrink-0">
          {action}
        </Link>
      ) : null}
    </div>
    <div className="p-4">{children}</div>
  </section>
)
