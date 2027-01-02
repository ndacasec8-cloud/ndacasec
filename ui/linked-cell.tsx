import Link from "next/link"

export const LinkedCell = ({ href, title, detail }: { href: string; title: string; detail?: string | null }) => (
  <td className="px-4 py-2">
    <Link href={href} className="inline-flex min-h-11 flex-col justify-center break-words font-semibold text-[var(--color-primary)] hover:underline">
      {title}
      {detail ? <span className="text-sm font-normal text-gray-600 [overflow-wrap:anywhere]">{detail}</span> : null}
    </Link>
  </td>
)
