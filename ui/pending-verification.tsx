"use client"

import { useState, type FormEvent } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field } from "@/ui/field"
import { FileUpload } from "@/ui/file-upload"
import { uploadPortalFile } from "@/ui/upload-file"

export const PendingVerification = () => {
  const [error, setError] = useState("")
  const [done, setDone] = useState(false)
  const [pending, setPending] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPending(true)
    setError("")
    const file = (event.currentTarget.elements.namedItem("evidence") as HTMLInputElement).files?.[0]
    if (!file) {
      setPending(false)
      setError("Choose an evidence file.")
      return
    }
    let documentId = ""
    try {
      documentId = await uploadPortalFile(file, "verification_evidence")
    } catch (uploadError) {
      setPending(false)
      setError(uploadError instanceof Error ? uploadError.message : "Upload failed")
      return
    }
    const attached = await fetch("/api/verification/evidence", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ documentId }),
    })
    setPending(false)
    if (!attached.ok) {
      const body = (await attached.json()) as { error?: string }
      setError(body.error ?? "Evidence could not be attached")
      return
    }
    setDone(true)
  }

  return (
    <div className="space-y-4">
      <Alert>
        Your account is waiting for verification. Upload identity evidence for centre review.
        Gated career actions stay closed until approval.
      </Alert>
      {done ? <Alert tone="success">Evidence received. The centre will review it.</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <form className="max-w-md space-y-4" onSubmit={handleSubmit}>
        <Field id="evidence" label="Identity evidence" hint="PDF or DOCX.">
          <FileUpload id="evidence" name="evidence" accept=".pdf,.docx,application/pdf" required showEmptyHint={false} />
        </Field>
        <Button type="submit" disabled={pending}>
          {pending ? "Uploading…" : "Upload evidence"}
        </Button>
      </form>
    </div>
  )
}
