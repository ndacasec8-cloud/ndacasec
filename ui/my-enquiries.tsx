"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Textarea } from "@/ui/field"
import { formatDateTime } from "@/ui/format"
import { StatusBadge } from "@/ui/status-badge"

type Enquiry = {
  id: string
  subject: string
  status: string
  createdAt: string
  messages: { id: string; body: string; createdAt: string }[]
}

export const MyEnquiries = ({ initialRows }: { initialRows: Enquiry[] }) => {
  const [rows, setRows] = useState(initialRows)
  const [error, setError] = useState("")

  const followUp = async (id: string, message: string) => {
    setError("")
    const response = await fetch(`/api/enquiries/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "The follow-up could not be sent")
      return
    }
    const refreshed = await fetch("/api/enquiries")
    const payload = (await refreshed.json()) as { rows: Enquiry[] }
    setRows(payload.rows)
  }

  return (
    <div className="space-y-4">
      {error ? <Alert tone="error">{error}</Alert> : null}
      {rows.length === 0 ? <p className="type-help">You have not sent an enquiry yet.</p> : null}
      {rows.map((row) => (
        <article key={row.id} className="rounded border border-[var(--color-border)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">{row.subject}</h2>
            <StatusBadge status={row.status} />
          </div>
          <ol className="mt-3 space-y-2">
            {row.messages.map((message) => (
              <li key={message.id}>
                <p>{message.body}</p>
                <p className="type-help">{formatDateTime(message.createdAt)}</p>
              </li>
            ))}
          </ol>
          {row.status !== "closed" ? (
            <form
              className="mt-3 grid gap-2"
              onSubmit={(event) => {
                event.preventDefault()
                const form = new FormData(event.currentTarget)
                void followUp(row.id, String(form.get("message") ?? ""))
              }}
            >
              <Field id={`follow-${row.id}`} label="Follow up">
                <Textarea id={`follow-${row.id}`} name="message" required />
              </Field>
              <Button type="submit">Send follow-up</Button>
            </form>
          ) : null}
        </article>
      ))}
    </div>
  )
}
