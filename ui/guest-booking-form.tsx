"use client"

import { useState, type FormEvent } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select, Textarea } from "@/ui/field"
import { formatDateTime } from "@/ui/format"

const PURPOSES = [
  "CV & cover letter review",
  "Interview prep",
  "Career path",
  "Internship/job search",
  "Other",
]

export const GuestBookingForm = ({
  slots,
}: {
  slots: { id: string; startsAt: string; counsellorName: string; mode: string }[]
}) => {
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const form = new FormData(event.currentTarget)
    const response = await fetch("/api/counselling/bookings", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        slotId: String(form.get("slotId") ?? ""),
        purpose: String(form.get("purpose") ?? ""),
        details: `${String(form.get("preferred") ?? "")}\n${String(form.get("notes") ?? "")}`.trim(),
        guestName: String(form.get("name") ?? ""),
        guestEmail: String(form.get("email") ?? ""),
        website: String(form.get("website") ?? ""),
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "The request could not be sent")
      return
    }
    setMessage("Your counselling request was received.")
  }

  if (slots.length === 0) {
    return <p className="type-help">No open slots. Check back or contact the centre.</p>
  }

  return (
    <form className="mx-auto grid max-w-xl gap-3 text-left" onSubmit={(event) => void submit(event)}>
      {error ? <Alert tone="error">{error}</Alert> : null}
      {message ? <Alert tone="success">{message}</Alert> : null}
      <input className="hidden" name="website" tabIndex={-1} autoComplete="off" />
      <Field id="guest-name" label="Name">
        <Input id="guest-name" name="name" required />
      </Field>
      <Field id="guest-email" label="Email">
        <Input id="guest-email" name="email" type="email" required />
      </Field>
      <Field id="guest-slot" label="Preferred date and time">
        <Select id="guest-slot" name="slotId" required>
          {slots.map((slot) => (
            <option key={slot.id} value={slot.id}>
              {formatDateTime(slot.startsAt)} · {slot.counsellorName} · {slot.mode === "online" ? "Online" : "In person"}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="guest-purpose" label="Purpose">
        <Select id="guest-purpose" name="purpose" required>
          {PURPOSES.map((purpose) => (
            <option key={purpose} value={purpose}>
              {purpose}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="guest-notes" label="Notes">
        <Textarea id="guest-notes" name="notes" />
      </Field>
      <Button type="submit">Request a session</Button>
    </form>
  )
}
