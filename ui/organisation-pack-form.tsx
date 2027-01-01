"use client"

import { useState, type FormEvent } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input } from "@/ui/field"
import { uploadPortalFile } from "@/ui/upload-file"

const KINDS = [
  ["cac_certificate", "CAC certificate"],
  ["company_profile", "Company profile"],
  ["contact_identification", "Contact identification"],
] as const

export const OrganisationPackForm = () => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const form = event.currentTarget
    try {
      for (const [kind] of KINDS) {
        const file = (form.elements.namedItem(kind) as HTMLInputElement).files?.[0]
        if (!file) throw new Error("Upload all three CAC pack documents.")
        const documentId = await uploadPortalFile(file, kind)
        const attached = await fetch("/api/employer/organisation", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ documentId, kind }),
        })
        const body = (await attached.json()) as { error?: string }
        if (!attached.ok) throw new Error(body.error ?? "Document could not be attached")
      }
      setMessage("CAC pack submitted for centre review.")
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "CAC pack could not be saved")
    }
  }

  return (
    <form className="mt-6 max-w-xl space-y-4" onSubmit={(event) => void submit(event)}>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      {KINDS.map(([kind, label]) => (
        <Field key={kind} id={kind} label={label} hint="PDF or DOCX.">
          <Input id={kind} name={kind} type="file" accept=".pdf,.docx,application/pdf" required />
        </Field>
      ))}
      <Button type="submit">Submit CAC pack</Button>
    </form>
  )
}
