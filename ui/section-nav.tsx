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
          className={active ? "ui-button ui-button-primary" : "ui-button ui-button-secondary"}
        >
          {item.label}
        </Link>
      )
    })}
  </nav>
)
