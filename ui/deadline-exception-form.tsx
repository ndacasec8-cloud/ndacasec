"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Textarea } from "@/ui/field"

export const DeadlineExceptionForm = ({ opportunityId }: { opportunityId: string }) => {
  const router = useRouter()
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const form = new FormData(event.currentTarget)
    const expiresAt = String(form.get("expiresAt") ?? "")
    const reason = String(form.get("reason") ?? "").trim()
    const applicantEmail = String(form.get("applicantEmail") ?? "").trim()
    if (!expiresAt || !reason) {
      setError("Enter the date the exception ends and a reason.")
      return
    }
    setBusy(true)
    const response = await fetch(`/api/admin/opportunities/${opportunityId}/exceptions`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        expiresAt: new Date(expiresAt).toISOString(),
        reason,
        ...(applicantEmail ? { applicantEmail } : {}),
      }),
    })
    const body = (await response.json()) as { error?: string }
    setBusy(false)
    if (!response.ok) {
      setError(body.error ?? "The exception could not be saved")
      return
    }
    setMessage(
      applicantEmail
        ? "That applicant can apply until the date you chose."
        : "People can apply to this opportunity until the date you chose.",
    )
    event.currentTarget.reset()
    router.refresh()
  }

  return (
    <form className="grid max-w-xl gap-4" onSubmit={(event) => void submit(event)}>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field id="expiresAt" label="Applications allowed until">
        <Input id="expiresAt" name="expiresAt" type="datetime-local" required />
      </Field>
      <Field
        id="applicantEmail"
        label="Applicant email"
        hint="Optional. Leave blank to reopen the opportunity for everyone."
      >
        <Input id="applicantEmail" name="applicantEmail" type="email" />
      </Field>
      <Field id="reason" label="Reason" hint="Saved in the audit trail. Say why the deadline is being extended.">
        <Textarea id="reason" name="reason" required maxLength={500} />
      </Field>
      <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Allow late applications"}</Button>
    </form>
  )
}
