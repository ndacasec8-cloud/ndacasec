"use client"

import { useState, type FormEvent } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input } from "@/ui/field"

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
    const grantResponse = await fetch("/api/files/sign-upload", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        filename: file.name,
        contentType: file.type,
        byteSize: file.size,
        purpose: "verification_evidence",
      }),
    })
    const grant = (await grantResponse.json()) as {
      error?: string
      documentId?: string
      upload?: { url: string; headers: Record<string, string> }
    }
    if (!grantResponse.ok || !grant.documentId || !grant.upload) {
      setPending(false)
      setError(grant.error ?? "Upload could not start")
      return
    }
    const uploaded = await fetch(grant.upload.url, {
      method: "PUT",
      headers: grant.upload.headers,
      body: file,
    })
    if (!uploaded.ok) {
      setPending(false)
      setError("The file could not be stored")
      return
    }
    const completed = await fetch("/api/files/complete", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ documentId: grant.documentId }),
    })
    if (!completed.ok) {
      setPending(false)
      setError("The file failed validation")
      return
    }
    const attached = await fetch("/api/verification/evidence", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ documentId: grant.documentId }),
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
          <Input id="evidence" name="evidence" type="file" accept=".pdf,.docx,application/pdf" required />
        </Field>
        <Button type="submit" disabled={pending}>
          {pending ? "Uploading…" : "Upload evidence"}
        </Button>
      </form>
    </div>
  )
}
