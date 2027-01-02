"use client"

import { useCallback, useMemo, useSyncExternalStore } from "react"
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
const listeners = new Set<() => void>()
const emit = () => {
  for (const listener of listeners) listener()
}

const readDismissed = (userKey: string) => {
  try {
    const stored = window.localStorage.getItem(storageKey(userKey))
    return stored ? (JSON.parse(stored) as string[]) : []
  } catch {
    return []
  }
}

export const AnnouncementsPanel = ({
  items,
  userKey,
}: {
  items: AnnouncementItem[]
  userKey: string
}) => {
  const subscribe = useCallback((onStoreChange: () => void) => {
    listeners.add(onStoreChange)
    window.addEventListener("storage", onStoreChange)
    return () => {
      listeners.delete(onStoreChange)
      window.removeEventListener("storage", onStoreChange)
    }
  }, [])
  const snapshot = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(storageKey(userKey)) ?? "[]",
    () => "[]",
  )
  const dismissed = useMemo(() => {
    try {
      return JSON.parse(snapshot) as string[]
    } catch {
      return readDismissed(userKey)
    }
  }, [snapshot, userKey])

  const visible = items.filter((item) => !dismissed.includes(item.id))
  if (visible.length === 0) return null

  const dismiss = (id: string) => {
    const next = [...dismissed, id]
    window.localStorage.setItem(storageKey(userKey), JSON.stringify(next))
    emit()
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
