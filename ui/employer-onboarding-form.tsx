"use client"

import { useState, type FormEvent } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Textarea } from "@/ui/field"
import { ProfileProgress } from "@/ui/profile-progress"
import type { ProfileCopy } from "@/ui/profile-fields"
import { SectionCard } from "@/ui/section-card"
import { uploadPortalFile } from "@/ui/upload-file"
import { UploadRow } from "@/ui/upload-row"

const KINDS = ["cac_certificate", "company_profile", "contact_identification"] as const

type OrganisationState = {
  organisation: {
    name: string
    cacNumber: string | null
    contactPerson: string | null
    phone: string | null
    industry: string | null
    address: string | null
    website: string | null
    description: string | null
    status: string
  }
  documents: { kind: string; filename: string; documentId: string }[]
  missing: string[]
  completeness: number
  checklist: { key: string; done: boolean }[]
}

export const EmployerOnboardingForm = ({
  initial,
  copy,
}: {
  initial: OrganisationState
  copy: ProfileCopy
}) => {
  const [state, setState] = useState(initial)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const pending = state.organisation.status === "pending_review"
  const approved = state.organisation.status === "approved"
  const canSubmit = state.completeness === 100 && !pending && !approved

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const form = new FormData(event.currentTarget)
    const payload: Record<string, string> = {}
    for (const [key, value] of form.entries()) payload[key] = String(value)
    const response = await fetch("/api/employer/organisation", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    })
    const body = (await response.json()) as OrganisationState & { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Organisation details could not be saved")
      return
    }
    setState(body)
    setMessage("Organisation details saved.")
  }

  const upload = async (event: FormEvent<HTMLFormElement>, kind: string) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const file = (event.currentTarget.elements.namedItem(kind) as HTMLInputElement).files?.[0]
    if (!file) return
    try {
      const documentId = await uploadPortalFile(file, kind)
      const attached = await fetch("/api/employer/organisation", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ documentId, kind }),
      })
      const body = (await attached.json()) as OrganisationState & { error?: string }
      if (!attached.ok) throw new Error(body.error ?? "Document could not be attached")
      setState(body)
      setMessage("Document saved.")
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Document could not be saved")
    }
  }

  const submit = async () => {
    setError("")
    setMessage("")
    const submitted = await fetch("/api/employer/organisation", { method: "PUT" })
    const body = (await submitted.json()) as OrganisationState & { error?: string }
    if (!submitted.ok) {
      setError(body.error ?? copy.submitDisabled)
      return
    }
    setState(body)
    setMessage("Submitted for centre approval.")
  }

  const documentFor = (kind: string) => state.documents.find((row) => row.kind === kind)

  return (
    <div className="space-y-6">
      <ProfileProgress completeness={state.completeness} checklist={state.checklist} copy={copy} />
      {pending ? <Alert>{copy.pendingBanner}</Alert> : null}
      {state.organisation.status === "rejected" ? (
        <Alert tone="error">{copy.rejectedBanner}</Alert>
      ) : null}

      <SectionCard title={copy.organisationSection}>
        <form className="grid gap-4 md:grid-cols-2" onSubmit={save}>
          <Field id="organisationName" label={copy.labels.name ?? "Organisation name"}>
            <Input id="organisationName" name="name" defaultValue={state.organisation.name} />
          </Field>
          <Field id="cacNumber" label={copy.labels.cacNumber ?? "CAC number"}>
            <Input id="cacNumber" name="cacNumber" defaultValue={state.organisation.cacNumber ?? ""} />
          </Field>
          <Field id="industry" label={copy.labels.industry ?? "Industry"}>
            <Input id="industry" name="industry" defaultValue={state.organisation.industry ?? ""} />
          </Field>
          <Field id="address" label={copy.labels.address ?? "Address"}>
            <Input id="address" name="address" defaultValue={state.organisation.address ?? ""} />
          </Field>
          <Field
            id="website"
            label={copy.labels.website ?? "Website"}
            hint="Include https:// so students can open the organisation site."
          >
            <Input id="website" name="website" defaultValue={state.organisation.website ?? ""} placeholder="https://" />
          </Field>
          <div className="md:col-span-2">
            <Field
              id="description"
              label={copy.labels.description ?? "Description"}
              hint="A short summary of the organisation and the roles it usually offers."
            >
              <Textarea id="description" name="description" defaultValue={state.organisation.description ?? ""} />
            </Field>
          </div>
          <div className="md:col-span-2">
            <Button type="submit">{copy.save}</Button>
          </div>
        </form>
      </SectionCard>

      <SectionCard title={copy.contactSection}>
        <form className="grid gap-4 md:grid-cols-2" onSubmit={save}>
          <Field id="contactPerson" label={copy.labels.contactPerson ?? "Contact person"}>
            <Input
              id="contactPerson"
              name="contactPerson"
              defaultValue={state.organisation.contactPerson ?? ""}
            />
          </Field>
          <Field id="phone" label={copy.labels.phoneNumber ?? "Phone number"}>
            <Input id="phone" name="phone" defaultValue={state.organisation.phone ?? ""} />
          </Field>
          <div className="md:col-span-2">
            <Button type="submit">{copy.save}</Button>
          </div>
        </form>
      </SectionCard>

      <SectionCard title={copy.documentsSection}>
        <div className="space-y-4">
          {KINDS.map((kind) => {
            const current = documentFor(kind)
            return (
              <UploadRow
                key={kind}
                kind={kind}
                accept=".pdf,.docx,application/pdf"
                current={current ? { id: current.documentId, filename: current.filename } : null}
                copy={copy}
                onSubmit={(event) => void upload(event, kind)}
              />
            )
          })}
        </div>
      </SectionCard>

      <SectionCard title={copy.submitSection}>
        <p className="mb-4 type-help">{copy.submitHelp}</p>
        {!canSubmit && !pending && !approved ? (
          <p className="mb-4 type-help">{copy.submitDisabled}</p>
        ) : null}
        <Button type="button" disabled={!canSubmit} onClick={() => void submit()}>
          {copy.submitSection}
        </Button>
      </SectionCard>

      <div className="sticky bottom-4 z-10" aria-live="polite">
        {message ? <Alert tone="success">{message}</Alert> : null}
        {error ? <Alert tone="error">{error}</Alert> : null}
      </div>
    </div>
  )
}
