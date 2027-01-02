import Link from "next/link"
import { Avatar } from "@/ui/avatar"
import { StatusBadge } from "@/ui/status-badge"

export const PersonCell = ({
  href,
  name,
  detail,
  badge,
  accountId,
  avatarReady,
}: {
  href?: string
  name: string
  detail?: string | null
  badge?: { status: string; label?: string }
  accountId?: string
  avatarReady?: boolean
}) => {
  const content = (
    <>
      <Avatar accountId={accountId} name={name} size={32} ready={Boolean(avatarReady)} />
      <span className="min-w-0">
        <span className={`block font-semibold ${href ? "text-[var(--color-link)]" : "text-[var(--color-heading)]"}`}>{name}</span>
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
