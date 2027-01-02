import Link from "next/link"

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "?"

export const LinkedCell = ({ href, title, detail }: { href: string; title: string; detail?: string | null }) => (
  <td className="px-3 py-2">
    <Link href={href} className="inline-flex min-h-11 items-center gap-2.5 break-words">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-muted)] text-xs font-semibold text-[var(--color-heading)]" aria-hidden="true">
        {initials(title)}
      </span>
      <span className="font-semibold text-[var(--color-primary)] hover:underline">
        {title}
        {detail ? <span className="mt-0.5 block text-xs font-normal text-[var(--color-foreground)] [overflow-wrap:anywhere]">{detail}</span> : null}
      </span>
    </Link>
  </td>
)
