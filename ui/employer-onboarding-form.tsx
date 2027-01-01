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

type OrganisationState = {
  organisation: {
    name: string
    cacNumber: string | null
    contactPerson: string | null
    phone: string | null
    industry: string | null
    address: string | null
    status: string
  }
  documents: { kind: string }[]
  missing: string[]
  completeness: number
}

export const EmployerOnboardingForm = ({ initial }: { initial: OrganisationState }) => {
  const [state, setState] = useState(initial)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const form = new FormData(event.currentTarget)
    const response = await fetch("/api/employer/organisation", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        contactPerson: form.get("contactPerson"),
        cacNumber: form.get("cacNumber"),
        phone: form.get("phone"),
        industry: form.get("industry"),
        address: form.get("address"),
      }),
    })
    const body = (await response.json()) as OrganisationState & { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Organisation details could not be saved")
      return
    }
    setState(body)
    setMessage("Organisation details saved.")
  }

  const submitPack = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const form = event.currentTarget
    try {
      for (const [kind] of KINDS) {
        const file = (form.elements.namedItem(kind) as HTMLInputElement).files?.[0]
        if (!file) continue
        const documentId = await uploadPortalFile(file, kind)
        const attached = await fetch("/api/employer/organisation", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ documentId, kind }),
        })
        const body = (await attached.json()) as OrganisationState & { error?: string }
        if (!attached.ok) throw new Error(body.error ?? "Document could not be attached")
        setState(body)
      }
      const submitted = await fetch("/api/employer/organisation", { method: "PUT" })
      const body = (await submitted.json()) as OrganisationState & { error?: string }
      if (!submitted.ok) throw new Error(body.error ?? "Submit the full profile and CAC pack")
      setState(body)
      setMessage("Submitted for centre approval.")
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "CAC pack could not be saved")
    }
  }

  return (
    <div className="space-y-6">
      <p>
        Completeness: {state.completeness}%.{" "}
        {state.missing.length > 0 ? `Missing: ${state.missing.join(", ")}.` : "Required items are complete."}
      </p>
      {state.organisation.status === "pending_review" ? (
        <Alert>Pending approval. You cannot publish listings until the centre approves this organisation.</Alert>
      ) : null}
      {state.organisation.status === "rejected" ? (
        <Alert tone="error">This organisation was rejected. Update the details and resubmit.</Alert>
      ) : null}
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <form className="grid max-w-2xl gap-4" onSubmit={save}>
        <Field id="contactPerson" label="Contact person">
          <Input id="contactPerson" name="contactPerson" required defaultValue={state.organisation.contactPerson ?? ""} />
        </Field>
        <Field id="cacNumber" label="CAC number">
          <Input id="cacNumber" name="cacNumber" required defaultValue={state.organisation.cacNumber ?? ""} />
        </Field>
        <Field id="phone" label="Phone number">
          <Input id="phone" name="phone" required defaultValue={state.organisation.phone ?? ""} />
        </Field>
        <Field id="industry" label="Industry">
          <Input id="industry" name="industry" required defaultValue={state.organisation.industry ?? ""} />
        </Field>
        <Field id="address" label="Address">
          <Input id="address" name="address" required defaultValue={state.organisation.address ?? ""} />
        </Field>
        <Button type="submit">Save organisation details</Button>
      </form>
      <form className="max-w-xl space-y-4" onSubmit={(event) => void submitPack(event)}>
        {KINDS.map(([kind, label]) => (
          <Field key={kind} id={kind} label={label} hint="PDF or DOCX.">
            <Input id={kind} name={kind} type="file" accept=".pdf,.docx,application/pdf" />
          </Field>
        ))}
        <Button type="submit">Submit for approval</Button>
      </form>
    </div>
  )
}
