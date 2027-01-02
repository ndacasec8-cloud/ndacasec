"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Textarea } from "@/ui/field"

export const AdminApplicationActions = ({
  applicationId,
  opportunityId,
  centreNote,
}: {
  applicationId: string
  opportunityId: string
  centreNote: string | null
}) => {
  const router = useRouter()
  const [note, setNote] = useState(centreNote ?? "")
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const saveNote = async () => {
    setError("")
    setMessage("")
    if (!note.trim()) {
      setError("Enter a centre note first.")
      return
    }
    setBusy(true)
    const response = await fetch(`/api/admin/applications/${applicationId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "centre_note", note: note.trim() }),
    })
    const body = (await response.json()) as { error?: string }
    setBusy(false)
    if (!response.ok) {
      setError(body.error ?? "Could not save note")
      return
    }
    setMessage("Centre oversight note recorded.")
    router.refresh()
  }

  const pauseListing = async () => {
    setError("")
    setMessage("")
    setBusy(true)
    const response = await fetch(`/api/admin/applications/${applicationId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "pause_listing",
        opportunityId,
        reason: "Paused during application oversight review",
      }),
    })
    const body = (await response.json()) as { error?: string }
    setBusy(false)
    if (!response.ok) {
      setError(body.error ?? "Could not pause listing")
      return
    }
    setMessage("Opportunity listing paused for review.")
    router.refresh()
  }

  return (
    <div className="space-y-4">
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field id="centre-note" label="Centre note" hint="Applicants cannot see this note.">
        <Textarea id="centre-note" value={note} onChange={(event) => setNote(event.target.value)} />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => void saveNote()} disabled={busy}>
          Save centre note
        </Button>
        <Button type="button" variant="secondary" onClick={() => void pauseListing()} disabled={busy}>
          Pause listing
        </Button>
      </div>
    </div>
  )
}
