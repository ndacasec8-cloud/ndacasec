"use client"

import { useState } from "react"
import Link from "next/link"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"

type Notice = {
  id: string
  title: string
  body: string
  href: string | null
  readAt: Date | string | null
}

type Preference = {
  eventCategory: string
  emailEnabled: boolean
  inAppEnabled: boolean
}

export const NotificationCentre = ({
  initialRows,
  initialPreferences,
  page = 1,
}: {
  initialRows: Notice[]
  initialPreferences: Preference[]
  page?: number
}) => {
  const [rows, setRows] = useState(initialRows)
  const [preferences, setPreferences] = useState(initialPreferences)
  const [error, setError] = useState("")

  const reload = async () => {
    const [history, prefs] = await Promise.all([
      fetch(`/api/notifications?page=${page}`),
      fetch("/api/notifications?preferences=1"),
    ])
    if (!history.ok || !prefs.ok) {
      setError("Notifications could not be loaded")
      return
    }
    setRows(((await history.json()) as { rows: Notice[] }).rows)
    setPreferences(((await prefs.json()) as { rows: Preference[] }).rows)
  }

  const markRead = async (notificationId: string) => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ notificationId }),
    })
    await reload()
  }

  const savePreference = async (preference: Preference) => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(preference),
    })
    await reload()
  }

  return (
    <div className="space-y-6">
      {error ? <Alert tone="error">{error}</Alert> : null}
      <section>
        <h2 className="text-2xl font-semibold">Notification history</h2>
        <ul className="mt-3 space-y-3">
          {rows.map((row) => (
            <li
              key={row.id}
              className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-4"
            >
              <p className="font-semibold">{row.title}</p>
              <p>{row.body}</p>
              {row.href ? (
                <Link className="underline" href={row.href}>
                  Open related record
                </Link>
              ) : null}
              {!row.readAt ? (
                <div className="mt-2">
                  <Button type="button" variant="secondary" onClick={() => void markRead(row.id)}>
                    Mark as read
                  </Button>
                </div>
              ) : (
                <p className="mt-2 text-sm">Read</p>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="text-2xl font-semibold">Non-essential mail preferences</h2>
        <p className="mt-2">Security, verification, and required notices are always sent.</p>
        <ul className="mt-3 space-y-3">
          {preferences.map((preference) => (
            <li key={preference.eventCategory} className="flex flex-wrap items-center gap-3">
              <span className="min-w-40 font-semibold">{preference.eventCategory}</span>
              <label className="inline-flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  checked={preference.emailEnabled}
                  onChange={(event) =>
                    void savePreference({ ...preference, emailEnabled: event.target.checked })
                  }
                />
                Email
              </label>
              <label className="inline-flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  checked={preference.inAppEnabled}
                  onChange={(event) =>
                    void savePreference({ ...preference, inAppEnabled: event.target.checked })
                  }
                />
                In-app
              </label>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
