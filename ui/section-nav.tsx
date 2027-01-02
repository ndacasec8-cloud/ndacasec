import Link from "next/link"

export const SectionNav = ({
  label,
  current,
  items,
}: {
  label: string
  current: string
  items: { href: string; label: string }[]
}) => (
  <nav aria-label={label} className="mb-5 flex flex-wrap gap-2">
    {items.map((item) => {
      const active = current === item.href || current.startsWith(`${item.href}/`)
      return (
        <Link
          key={item.href}
          href={item.href}
          aria-current={active ? "page" : undefined}
          className={`inline-flex min-h-11 items-center rounded px-3 text-sm font-medium ${
            active
              ? "bg-[var(--color-primary)] text-[var(--color-on-primary)]"
              : "border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-foreground)] hover:bg-[var(--color-muted)]"
          }`}
        >
          {item.label}
        </Link>
      )
    })}
  </nav>
)
