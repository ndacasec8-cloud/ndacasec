"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { formatDate } from "@/ui/format"

export type AnnouncementItem = {
  id: string
  title: string
  body: string
  createdAt: string
  href?: string | null
}

const storageKey = (userKey: string) => `announcements-dismissed:${userKey}`

export const AnnouncementsPanel = ({
  items,
  userKey,
}: {
  items: AnnouncementItem[]
  userKey: string
}) => {
  const [dismissed, setDismissed] = useState<string[]>([])

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(storageKey(userKey))
      setDismissed(stored ? (JSON.parse(stored) as string[]) : [])
    } catch {
      setDismissed([])
    }
  }, [userKey])

  const visible = items.filter((item) => !dismissed.includes(item.id))
  if (visible.length === 0) return null

  const dismiss = (id: string) => {
    const next = [...dismissed, id]
    setDismissed(next)
    window.localStorage.setItem(storageKey(userKey), JSON.stringify(next))
  }

  return (
    <section className="space-y-3" aria-label="Announcements">
      {visible.map((item) => (
        <article key={item.id} className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold text-[var(--color-heading)]">{item.title}</h2>
              <p className="mt-1 type-help">{formatDate(item.createdAt)}</p>
              <p className="mt-2 text-sm text-[var(--color-foreground)]">{item.body}</p>
              {item.href ? (
                <Link href={item.href} className="mt-2 inline-flex min-h-11 items-center font-medium text-[var(--color-link)]">
                  Read more
                </Link>
              ) : null}
            </div>
            <button
              type="button"
              className="min-h-11 min-w-11 text-sm text-[var(--color-muted-foreground)]"
              onClick={() => dismiss(item.id)}
            >
              Dismiss
            </button>
          </div>
        </article>
      ))}
    </section>
  )
}
