"use client"

import { useState, type FormEvent } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select, Textarea } from "@/ui/field"

const PURPOSES = [
  "CV & Cover Letter Review",
  "Interview Preparation",
  "Career Path Guidance",
  "Internship/Job Search Support",
  "Other",
]

export const GuestBookingForm = () => {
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
        purpose: String(form.get("purpose") ?? ""),
        details: String(form.get("notes") ?? ""),
        preferredDate: String(form.get("preferredDate") ?? ""),
        preferredTime: String(form.get("preferredTime") ?? ""),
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

  return (
    <form className="mx-auto grid max-w-xl gap-3 text-left" onSubmit={(event) => void submit(event)}>
      {error ? <Alert tone="error">{error}</Alert> : null}
      {message ? <Alert tone="success">{message}</Alert> : null}
      <input className="hidden" name="website" tabIndex={-1} autoComplete="off" />
      <Field id="guest-name" label="Full Name">
        <Input id="guest-name" name="name" required />
      </Field>
      <Field id="guest-email" label="Email Address">
        <Input id="guest-email" name="email" type="email" required />
      </Field>
      <Field id="guest-preferred-date" label="Preferred Date">
        <Input id="guest-preferred-date" name="preferredDate" type="date" required />
      </Field>
      <Field id="guest-preferred-time" label="Preferred Time">
        <Input id="guest-preferred-time" name="preferredTime" type="time" required />
      </Field>
      <Field id="guest-purpose" label="Purpose of Session">
        <Select id="guest-purpose" name="purpose" required defaultValue="">
          <option value="">Select a purpose</option>
          {PURPOSES.map((purpose) => (
            <option key={purpose} value={purpose}>
              {purpose}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="guest-notes" label="Additional Notes">
        <Textarea id="guest-notes" name="notes" />
      </Field>
      <Button type="submit">Submit Booking Request</Button>
    </form>
  )
}
