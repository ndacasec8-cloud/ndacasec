"use client"

import { useState, type FormEvent } from "react"
import { useSearchParams } from "next/navigation"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input } from "@/ui/field"

export const InviteForm = () => {
  const token = useSearchParams().get("token") ?? ""
  const [error, setError] = useState("")
  const [done, setDone] = useState(false)
  const [pending, setPending] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPending(true)
    setError("")
    const form = new FormData(event.currentTarget)
    const response = await fetch("/api/invitations/accept", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        token,
        fullName: form.get("fullName"),
        password: form.get("password"),
        privacyAccepted: form.get("privacyAccepted") === "on",
      }),
    })
    const body = (await response.json()) as { error?: string }
    setPending(false)
    if (!response.ok) {
      setError(body.error ?? "Invitation could not be accepted")
      return
    }
    setDone(true)
  }

  if (!token) {
    return <Alert tone="error">This invitation link is missing a token.</Alert>
  }
  if (done) {
    return <Alert tone="success">Staff account created. You can sign in now.</Alert>
  }

  return (
    <form className="mt-6 max-w-md space-y-4" onSubmit={handleSubmit}>
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field id="fullName" label="Full name">
        <Input id="fullName" name="fullName" required />
      </Field>
      <Field id="password" label="Password">
        <Input id="password" name="password" type="password" required />
      </Field>
      <label className="flex min-h-11 items-start gap-3">
        <input name="privacyAccepted" type="checkbox" required className="mt-1" />
        <span>I acknowledge the privacy notice.</span>
      </label>
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Activate staff account"}
      </Button>
    </form>
  )
}
