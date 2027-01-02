"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input } from "@/ui/field"

export const SeasonAttachForm = ({ seasonId }: { seasonId: string }) => {
  const router = useRouter()
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const opportunityId = String(new FormData(event.currentTarget).get("opportunityId") ?? "").trim()
    if (!opportunityId) {
      setError("Enter the opportunity identifier.")
      return
    }
    setBusy(true)
    const response = await fetch(`/api/seasons/${seasonId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "attach", opportunityId }),
    })
    const body = (await response.json()) as { error?: string }
    setBusy(false)
    if (!response.ok) {
      setError(body.error ?? "The opportunity could not be attached")
      return
    }
    setMessage("Opportunity attached to this season.")
    event.currentTarget.reset()
    router.refresh()
  }

  return (
    <form className="grid max-w-xl gap-3" onSubmit={(event) => void submit(event)}>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field id="opportunityId" label="Opportunity identifier" hint="Copy the identifier from the opportunity address.">
        <Input id="opportunityId" name="opportunityId" required />
      </Field>
      <Button type="submit" disabled={busy}>{busy ? "Attaching…" : "Attach opportunity"}</Button>
    </form>
  )
}
