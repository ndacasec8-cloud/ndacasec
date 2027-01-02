"use client"

import { useEffect, useId, useRef, useState } from "react"
import Link from "next/link"
import { Bell } from "lucide-react"
import { formatDateTime } from "@/ui/format"

type Notice = {
  id: string
  title: string
  body: string
  href: string | null
  readAt: string | Date | null
  createdAt: string | Date
}

export const NotificationBell = () => {
  const [open, setOpen] = useState(false)
  const [rows, setRows] = useState<Notice[]>([])
  const [unread, setUnread] = useState(0)
  const panelId = useId()
  const root = useRef<HTMLDivElement>(null)

  const load = async () => {
    const response = await fetch("/api/notifications?bell=1")
    if (!response.ok) return
    const body = (await response.json()) as { rows: Notice[]; unread: number }
    setRows(body.rows)
    setUnread(body.unread)
  }

  useEffect(() => {
    let active = true
    void fetch("/api/notifications?bell=1")
      .then(async (response) => {
        if (!response.ok || !active) return
        const body = (await response.json()) as { rows: Notice[]; unread: number }
        setRows(body.rows)
        setUnread(body.unread)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const onPointer = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    document.addEventListener("mousedown", onPointer)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onPointer)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  const markAll = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    })
    await load()
  }

  return (
    <div className="relative" ref={root}>
      <button
        type="button"
        className="relative inline-flex min-h-11 min-w-11 items-center justify-center rounded text-[var(--color-foreground)] hover:bg-[var(--color-muted)]"
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <Bell size={18} aria-hidden="true" />
        {unread > 0 ? (
          <span className="absolute right-1 top-1 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-primary)] px-1 text-[0.625rem] font-semibold text-white">
            {unread}
          </span>
        ) : null}
      </button>
      {open ? (
        <div
          id={panelId}
          role="dialog"
          aria-label="Latest notifications"
          className="absolute right-0 z-30 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-3 shadow-lg"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="font-semibold">Notifications</p>
            <button type="button" className="min-h-11 text-sm text-[var(--color-link)]" onClick={() => void markAll()}>
              Mark all read
            </button>
          </div>
          {rows.length === 0 ? (
            <p className="type-help py-4 text-center">No notifications yet.</p>
          ) : (
            <ul className="max-h-80 space-y-2 overflow-y-auto">
              {rows.map((row) => (
                <li key={row.id} className="rounded border border-[var(--color-border)] p-2">
                  <p className="text-sm font-medium">{row.title}</p>
                  <p className="type-help">{formatDateTime(row.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
          <Link href="/account#notifications" className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-[var(--color-link)]">
            View all
          </Link>
        </div>
      ) : null}
    </div>
  )
}
