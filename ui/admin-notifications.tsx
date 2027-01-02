"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Textarea } from "@/ui/field"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

export type TemplateRow = {
  id: string
  name: string
  usedFor: string
  subject: string
  body: string
  placeholders: string[]
  isCustom: boolean
}

export type EventRow = {
  eventType: string
  category: string
  essential: boolean
  portalEnabled: boolean
  emailEnabled: boolean
  portalEditable: boolean
  emailEditable: boolean
}

export type DeliveryRow = {
  id: string
  recipient: string
  title: string
  status: string
  attemptCount: number
  lastError: string | null
  createdAt: string
  updatedAt: string
  retryable: boolean
}

const eventLabel = (eventType: string) => eventType.replaceAll(".", " ")

export const AdminNotifications = ({
  initialTemplates,
  initialEvents,
  initialDelivery,
  senderName,
  supportEmail,
}: {
  initialTemplates: TemplateRow[]
  initialEvents: EventRow[]
  initialDelivery: DeliveryRow[]
  senderName: string
  supportEmail: string
}) => {
  const [templates, setTemplates] = useState(initialTemplates)
  const [events, setEvents] = useState(initialEvents)
  const [delivery, setDelivery] = useState(initialDelivery)
  const [selected, setSelected] = useState(initialTemplates[0]?.id ?? "generic")
  const current = templates.find((row) => row.id === selected) ?? templates[0]
  const [subject, setSubject] = useState(current?.subject ?? "")
  const [body, setBody] = useState(current?.body ?? "")
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const selectTemplate = (id: string) => {
    const row = templates.find((item) => item.id === id)
    if (!row) return
    setSelected(id)
    setSubject(row.subject)
    setBody(row.body)
    setMessage("")
    setError("")
  }

  const saveTemplate = async () => {
    setError("")
    setMessage("")
    const response = await fetch("/api/admin/notifications", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "template", id: selected, subject, body }),
    })
    const payload = (await response.json()) as TemplateRow & { error?: string }
    if (!response.ok) {
      setError(payload.error ?? "The template could not be saved")
      return
    }
    setTemplates((current) => current.map((row) => (row.id === payload.id ? payload : row)))
    setSubject(payload.subject)
    setBody(payload.body)
    setMessage("Template saved.")
  }

  const resetTemplate = async () => {
    setError("")
    setMessage("")
    const response = await fetch("/api/admin/notifications", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "template_reset", id: selected }),
    })
    const payload = (await response.json()) as TemplateRow & { error?: string }
    if (!response.ok) {
      setError(payload.error ?? "The template could not be reset")
      return
    }
    setTemplates((current) => current.map((row) => (row.id === payload.id ? payload : row)))
    setSubject(payload.subject)
    setBody(payload.body)
    setMessage("Template restored to the default.")
  }

  const saveEvent = async (row: EventRow, next: Partial<Pick<EventRow, "portalEnabled" | "emailEnabled">>) => {
    setError("")
    setMessage("")
    const response = await fetch("/api/admin/notifications", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        kind: "event",
        eventType: row.eventType,
        portalEnabled: next.portalEnabled ?? row.portalEnabled,
        emailEnabled: next.emailEnabled ?? row.emailEnabled,
      }),
    })
    const payload = (await response.json()) as EventRow & { error?: string }
    if (!response.ok) {
      setError(payload.error ?? "The event channels could not be saved")
      return
    }
    setEvents((current) => current.map((item) => (item.eventType === payload.eventType ? payload : item)))
    setMessage(`Channels updated for ${eventLabel(payload.eventType)}.`)
  }

  const retry = async (id: string) => {
    setError("")
    setMessage("")
    const response = await fetch("/api/admin/notifications", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "retry", id }),
    })
    const payload = (await response.json()) as { error?: string; status?: string }
    if (!response.ok) {
      setError(payload.error ?? "The delivery could not be retried")
      return
    }
    setDelivery((current) =>
      current.map((row) =>
        row.id === id
          ? { ...row, status: payload.status ?? "pending", attemptCount: 0, lastError: null, retryable: false }
          : row,
      ),
    )
    setMessage("Failed delivery queued for another attempt.")
  }

  return (
    <div className="space-y-8">
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}

      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
        <h2 className="text-lg font-semibold">Email templates</h2>
        <p className="mt-2 type-help">
          Every email still uses the school brand, sender name {senderName}, and support address {supportEmail}. Use
          placeholders such as {"{{code}}"}, {"{{url}}"}, {"{{title}}"}, and {"{{body}}"}.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {templates.map((row) => (
            <button
              key={row.id}
              type="button"
              className={`min-h-10 rounded-lg px-4 text-sm font-semibold ${
                selected === row.id
                  ? "bg-[var(--color-primary)] text-white"
                  : "border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-foreground)]"
              }`}
              onClick={() => selectTemplate(row.id)}
            >
              {row.name}
              {row.isCustom ? " · custom" : ""}
            </button>
          ))}
        </div>
        {current ? (
          <div className="mt-5 space-y-4">
            <p className="type-help">{current.usedFor}</p>
            <p className="type-help">
              Allowed placeholders: {current.placeholders.map((item) => `{{${item}}}`).join(", ")}
            </p>
            <Field id="template-subject" label="Subject">
              <Input id="template-subject" value={subject} onChange={(event) => setSubject(event.target.value)} />
            </Field>
            <Field id="template-body" label="Body">
              <Textarea id="template-body" rows={6} value={body} onChange={(event) => setBody(event.target.value)} />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={() => void saveTemplate()}>
                Save template
              </Button>
              <Button type="button" variant="secondary" onClick={() => void resetTemplate()}>
                Reset to default
              </Button>
            </div>
          </div>
        ) : null}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Notification events</h2>
        <p className="mb-3 type-help">
          Turn portal or email delivery on or off where it is safe. Security and verification emails stay on.
        </p>
        <Table headers={["Event", "Category", "Portal", "Email", "Notes"]}>
          {events.map((row) => (
            <tr key={row.eventType} className="border-t border-[var(--color-border)]">
              <td className="px-4 py-3 text-sm">{eventLabel(row.eventType)}</td>
              <td className="px-4 py-3 text-sm">{row.category}</td>
              <td className="px-4 py-3 text-sm">
                <label className="inline-flex min-h-11 items-center gap-2">
                  <input
                    type="checkbox"
                    checked={row.portalEnabled}
                    disabled={!row.portalEditable}
                    onChange={(event) => void saveEvent(row, { portalEnabled: event.target.checked })}
                  />
                  Portal
                </label>
              </td>
              <td className="px-4 py-3 text-sm">
                <label className="inline-flex min-h-11 items-center gap-2">
                  <input
                    type="checkbox"
                    checked={row.emailEnabled}
                    disabled={!row.emailEditable}
                    onChange={(event) => void saveEvent(row, { emailEnabled: event.target.checked })}
                  />
                  Email
                </label>
              </td>
              <td className="px-4 py-3 type-help">
                {row.essential ? "Required notice" : "Follows user preference when on"}
              </td>
            </tr>
          ))}
        </Table>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Delivery log</h2>
        <p className="mb-3 type-help">
          Shows recipient, title, status, time, and retries. Message bodies from verification and password emails are not
          shown.
        </p>
        <Table headers={["Recipient", "Title", "Status", "Attempts", "Updated", "Last error", "Actions"]}>
          {delivery.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-4 py-6 text-center type-help">
                No emails have been queued.
              </td>
            </tr>
          ) : (
            delivery.map((row) => (
              <tr key={row.id} className="border-t border-[var(--color-border)]">
                <td className="px-4 py-3 text-sm">{row.recipient}</td>
                <td className="px-4 py-3 text-sm">{row.title}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={row.status} />
                </td>
                <td className="px-4 py-3 text-sm">{row.attemptCount}</td>
                <td className="px-4 py-3 text-sm">{row.updatedAt.slice(0, 16).replace("T", " ")}</td>
                <td className="px-4 py-3 text-sm">{row.lastError ?? "—"}</td>
                <td className="px-4 py-3">
                  {row.retryable ? (
                    <Button type="button" variant="secondary" onClick={() => void retry(row.id)}>
                      Retry
                    </Button>
                  ) : null}
                </td>
              </tr>
            ))
          )}
        </Table>
      </section>
    </div>
  )
}
