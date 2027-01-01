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
  <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
    <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
      <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
      {href ? (
        <Link href={href} className="text-sm font-medium text-[var(--color-primary)] hover:underline">
          {action}
        </Link>
      ) : null}
    </div>
    <div className="p-6">{children}</div>
  </section>
)
