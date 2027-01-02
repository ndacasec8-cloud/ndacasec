"use client"

import { useState } from "react"

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "?"

export const Avatar = ({
  accountId,
  name,
  size = 40,
  ready = false,
  version,
}: {
  accountId?: string | null
  name: string
  size?: number
  ready?: boolean
  version?: number | string | null
}) => {
  const [failed, setFailed] = useState(false)
  const showImage = Boolean(accountId && ready && !failed)
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--color-muted)] text-xs font-semibold text-[var(--color-heading)]"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {showImage ? (
        // Avatars are served from the portal origin after a signed-in check.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/api/avatars/${accountId}/${size <= 128 ? 128 : 512}${version ? `?v=${version}` : ""}`}
          alt=""
          width={size}
          height={size}
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        initials(name)
      )}
    </span>
  )
}
