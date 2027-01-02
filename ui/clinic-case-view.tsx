"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Textarea } from "@/ui/field"
import { FileUpload } from "@/ui/file-upload"
import { formatDateTime } from "@/ui/format"
import { StatusBadge } from "@/ui/status-badge"
import { uploadPortalFile } from "@/ui/upload-file"

export const ClinicCaseView = ({
  caseId,
  status,
  note,
  events,
}: {
  caseId: string
  status: string
  note: string | null
  events: { id: string; action: string; comment: string | null; createdAt: string }[]
}) => {
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const [file, setFile] = useState<File | null>(null)

  const resubmit = async (form: FormData) => {
    setError("")
    const documentId = file ? await uploadPortalFile(file, "cv") : undefined
    const response = await fetch(`/api/clinic/${caseId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "resubmit",
        documentId,
        note: String(form.get("note") ?? ""),
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "The CV could not be resubmitted")
      return
    }
    setMessage("CV resubmitted.")
  }

  return (
    <div className="space-y-4">
      <StatusBadge status={status} />
      {note ? <p>{note}</p> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      {message ? <Alert tone="success">{message}</Alert> : null}
      <ol className="space-y-3">
        {events.map((event) => (
          <li key={event.id} className="rounded border border-[var(--color-border)] p-3">
            <p className="font-medium">{event.action.replaceAll("_", " ")}</p>
            <p className="type-help">{formatDateTime(event.createdAt)}</p>
            {event.comment ? <p className="mt-2">{event.comment}</p> : null}
          </li>
        ))}
      </ol>
      {status === "needs_revision" ? (
        <form
          className="grid max-w-xl gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            void resubmit(new FormData(event.currentTarget))
          }}
        >
          <Field id="resubmit-file" label="Revised CV file">
            <FileUpload id="resubmit-file" accept=".pdf,.docx,application/pdf" onFileChange={setFile} />
          </Field>
          <Field id="resubmit-note" label="Note">
            <Textarea id="resubmit-note" name="note" />
          </Field>
          <Button type="submit">Resubmit</Button>
        </form>
      ) : null}
    </div>
  )
}
