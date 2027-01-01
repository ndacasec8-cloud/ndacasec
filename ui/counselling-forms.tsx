"use client"

import { useState, type FormEvent } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Textarea } from "@/ui/field"

export const PublishSlotForm = () => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const form = new FormData(event.currentTarget)
    const response = await fetch("/api/counselling/slots", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        startsAt: new Date(String(form.get("startsAt") ?? "")).toISOString(),
        endsAt: new Date(String(form.get("endsAt") ?? "")).toISOString(),
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Slot could not be published")
      return
    }
    setMessage("Slot published.")
  }

  return (
    <form className="mb-8 grid max-w-xl gap-4" onSubmit={(event) => void submit(event)}>
      <h2 className="text-2xl font-semibold">Publish a slot</h2>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field id="startsAt" label="Starts">
        <Input id="startsAt" name="startsAt" type="datetime-local" required />
      </Field>
      <Field id="endsAt" label="Ends">
        <Input id="endsAt" name="endsAt" type="datetime-local" required />
      </Field>
      <Button type="submit">Publish slot</Button>
    </form>
  )
}

export const BookSlotForm = ({ slotId }: { slotId: string }) => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const form = new FormData(event.currentTarget)
    const response = await fetch("/api/counselling/bookings", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        slotId,
        purpose: String(form.get("purpose") ?? ""),
        details: String(form.get("details") ?? ""),
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Booking could not be saved")
      return
    }
    setMessage("Booking requested.")
  }

  return (
    <form className="space-y-2" onSubmit={(event) => void submit(event)}>
      <Field id={`purpose-${slotId}`} label="Purpose">
        <Input id={`purpose-${slotId}`} name="purpose" required />
      </Field>
      <Field id={`details-${slotId}`} label="Details">
        <Textarea id={`details-${slotId}`} name="details" />
      </Field>
      <Button type="submit">Book slot</Button>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
    </form>
  )
}

export const ReviewBookingForm = ({ bookingId }: { bookingId: string }) => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const decide = async (action: "approve" | "reject") => {
    setError("")
    setMessage("")
    const response = await fetch(`/api/counselling/bookings/${bookingId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action,
        meetingLink: action === "approve" ? "https://meet.example.edu/session" : undefined,
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Booking could not be updated")
      return
    }
    setMessage(action === "approve" ? "Booking approved." : "Booking rejected.")
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" onClick={() => void decide("approve")}>
        Approve booking
      </Button>
      <Button type="button" variant="secondary" onClick={() => void decide("reject")}>
        Reject booking
      </Button>
      {message ? <p role="status">{message}</p> : null}
      {error ? <p role="alert">{error}</p> : null}
    </div>
  )
}

export const CaseNoteForm = () => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const form = new FormData(event.currentTarget)
    const response = await fetch("/api/case-notes", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        subjectAccountId: String(form.get("subjectAccountId") ?? ""),
        body: String(form.get("body") ?? ""),
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Case note could not be saved")
      return
    }
    setMessage("Private case note saved.")
  }

  return (
    <form className="mt-8 grid max-w-xl gap-4" onSubmit={(event) => void submit(event)}>
      <h2 className="text-2xl font-semibold">Write a private case note</h2>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field id="subjectAccountId" label="Student account id">
        <Input id="subjectAccountId" name="subjectAccountId" required />
      </Field>
      <Field id="body" label="Note">
        <Textarea id="body" name="body" required />
      </Field>
      <Button type="submit">Save case note</Button>
    </form>
  )
}
