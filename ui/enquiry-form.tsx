"use client"

import { useState, type FormEvent } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Textarea } from "@/ui/field"

export const EnquiryForm = () => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setMessage("")
    setError("")
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setBusy(true)
    const response = await fetch("/api/enquiries", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: String(form.get("name") ?? ""),
        email: String(form.get("email") ?? ""),
        subject: String(form.get("subject") ?? ""),
        message: String(form.get("message") ?? ""),
        website: String(form.get("website") ?? ""),
      }),
    })
    const body = (await response.json()) as { error?: string; message?: string }
    setBusy(false)
    if (!response.ok) {
      setError(body.error ?? "The enquiry could not be sent")
      return
    }
    setMessage(body.message ?? "Thank you. The centre has received your enquiry.")
    formElement.reset()
  }

  return (
    <form className="mt-8 space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 shadow-sm" onSubmit={(event) => void submit(event)}>
      <h2 className="text-xl font-semibold">Send an enquiry</h2>
      <p className="type-help">The centre reads these messages. This form does not send you a reply email.</p>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <div className="grid gap-4 md:grid-cols-2">
        <Field id="enquiry-name" label="Your name">
          <Input id="enquiry-name" name="name" required maxLength={120} autoComplete="name" />
        </Field>
        <Field id="enquiry-email" label="Email">
          <Input id="enquiry-email" name="email" type="email" required maxLength={200} autoComplete="email" />
        </Field>
      </div>
      <Field id="enquiry-subject" label="Subject">
        <Input id="enquiry-subject" name="subject" required maxLength={160} />
      </Field>
      <Field id="enquiry-message" label="Message">
        <Textarea id="enquiry-message" name="message" required maxLength={4000} />
      </Field>
      <div className="hidden" aria-hidden="true">
        <label htmlFor="enquiry-website">Website</label>
        <input id="enquiry-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <Button type="submit" disabled={busy}>
        {busy ? "Sending…" : "Send enquiry"}
      </Button>
    </form>
  )
}
