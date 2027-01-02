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
  <nav aria-label={label} className="ui-tabs mb-5">
    {items.map((item) => {
      const active = current === item.href || current.startsWith(`${item.href}/`)
      return (
        <Link
          key={item.href}
          href={item.href}
          aria-current={active ? "page" : undefined}
          className="ui-tab"
        >
          {item.label}
        </Link>
      )
    })}
  </nav>
)
