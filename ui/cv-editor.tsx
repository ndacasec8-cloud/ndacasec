"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { ConfirmDialog } from "@/ui/confirm-dialog"
import { CvPreview } from "@/ui/cv-preview"
import { CvTemplatePicker } from "@/ui/cv-template-picker"
import { Field, Input, Textarea } from "@/ui/field"

type Entry = Record<string, string>

type Sections = {
  personal: Entry
  education: Entry[]
  experience: Entry[]
  skills: Entry[]
  projects: Entry[]
  certifications: Entry[]
  referees: Entry[]
}

const emptySections = (): Sections => ({
  personal: { fullName: "", email: "", phone: "", location: "", summary: "" },
  education: [],
  experience: [],
  skills: [],
  projects: [],
  certifications: [],
  referees: [],
})

const asEntry = (value: unknown): Entry =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Entry) : { text: String(value ?? "") }

const asList = (value: unknown): Entry[] => {
  if (Array.isArray(value)) return value.map((item) => asEntry(item))
  if (typeof value === "string" && value.trim()) return [{ text: value }]
  return []
}

const hydrate = (raw: unknown): Sections => {
  const source = (raw ?? {}) as Record<string, unknown>
  const base = emptySections()
  return {
    personal: { ...base.personal, ...asEntry(source.personal) },
    education: asList(source.education),
    experience: asList(source.experience),
    skills: asList(source.skills),
    projects: asList(source.projects),
    certifications: asList(source.certifications),
    referees: asList(source.referees),
  }
}

const LIST_FIELDS: { key: keyof Omit<Sections, "personal">; label: string; fields: { key: string; label: string }[] }[] = [
  { key: "education", label: "Education", fields: [{ key: "institution", label: "Institution" }, { key: "qualification", label: "Qualification" }, { key: "year", label: "Year" }] },
  { key: "experience", label: "Experience", fields: [{ key: "role", label: "Role" }, { key: "organisation", label: "Organisation" }, { key: "dates", label: "Dates" }, { key: "details", label: "Details" }] },
  { key: "skills", label: "Skills", fields: [{ key: "text", label: "Skill" }] },
  { key: "projects", label: "Projects", fields: [{ key: "name", label: "Project" }, { key: "details", label: "Details" }] },
  { key: "certifications", label: "Certifications", fields: [{ key: "name", label: "Certification" }, { key: "year", label: "Year" }] },
  { key: "referees", label: "Referees", fields: [{ key: "name", label: "Name" }, { key: "role", label: "Role" }, { key: "contact", label: "Contact" }] },
]

export const CvEditor = ({
  cvId,
  initialTitle,
  initialTemplate,
  initialSections,
}: {
  cvId?: string
  initialTitle?: string
  initialTemplate?: string
  initialSections?: unknown
}) => {
  const router = useRouter()
  const [title, setTitle] = useState(initialTitle ?? "My CV")
  const [template, setTemplate] = useState(initialTemplate ?? "classic")
  const [sections, setSections] = useState<Sections>(() => hydrate(initialSections))
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)
  const [confirmAttach, setConfirmAttach] = useState(false)
  const previewSections = useMemo(() => sections, [sections])

  const move = (key: keyof Omit<Sections, "personal">, index: number, direction: -1 | 1) => {
    setSections((current) => {
      const list = [...current[key]]
      const next = index + direction
      if (next < 0 || next >= list.length) return current
      const [item] = list.splice(index, 1)
      list.splice(next, 0, item)
      return { ...current, [key]: list }
    })
  }

  const save = async () => {
    setBusy(true)
    setError("")
    setMessage("")
    const payload = { title, template, sections }
    const response = await fetch(cvId ? `/api/cvs/${cvId}` : "/api/cvs", {
      method: cvId ? "PATCH" : "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(cvId ? { action: "update", ...payload } : payload),
    })
    const body = (await response.json()) as { id?: string; error?: string }
    setBusy(false)
    if (!response.ok) {
      setError(body.error ?? "The CV could not be saved")
      return null
    }
    setMessage("CV saved.")
    if (!cvId && body.id) router.push(`/cv/${body.id}`)
    return body.id ?? cvId ?? null
  }

  const act = async (action: "default" | "export" | "attach") => {
    const id = cvId ?? (await save())
    if (!id) return
    setBusy(true)
    setError("")
    const response = await fetch(`/api/cvs/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action }),
    })
    const body = (await response.json()) as { error?: string; documentId?: string }
    setBusy(false)
    if (!response.ok) {
      setError(body.error ?? "The CV action failed")
      return
    }
    if (action === "export" && body.documentId) {
      window.location.href = `/api/files/${body.documentId}/content`
      setMessage("PDF exported.")
      return
    }
    setMessage(action === "default" ? "This CV is now the default." : "Default CV attached to your profile.")
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        {error ? <Alert tone="error">{error}</Alert> : null}
        {message ? <Alert tone="success">{message}</Alert> : null}
        <Field id="cv-title" label="CV title">
          <Input id="cv-title" value={title} onChange={(event) => setTitle(event.target.value)} />
        </Field>
        <CvTemplatePicker value={template} onChange={setTemplate} />
        <section className="space-y-3 rounded-[var(--radius)] border border-[var(--color-border)] p-4">
          <h2 className="font-semibold">Personal details</h2>
          {(["fullName", "email", "phone", "location"] as const).map((key) => (
            <Field key={key} id={`personal-${key}`} label={key === "fullName" ? "Full name" : key[0]!.toUpperCase() + key.slice(1)}>
              <Input
                id={`personal-${key}`}
                value={sections.personal[key] ?? ""}
                onChange={(event) =>
                  setSections((current) => ({
                    ...current,
                    personal: { ...current.personal, [key]: event.target.value },
                  }))
                }
              />
            </Field>
          ))}
          <Field id="personal-summary" label="Summary">
            <Textarea
              id="personal-summary"
              value={sections.personal.summary ?? ""}
              onChange={(event) =>
                setSections((current) => ({
                  ...current,
                  personal: { ...current.personal, summary: event.target.value },
                }))
              }
            />
          </Field>
        </section>
        {LIST_FIELDS.map((section) => (
          <section key={section.key} className="space-y-3 rounded-[var(--radius)] border border-[var(--color-border)] p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-semibold">{section.label}</h2>
              <Button
                type="button"
                variant="secondary"
                onClick={() =>
                  setSections((current) => ({
                    ...current,
                    [section.key]: [...current[section.key], {}],
                  }))
                }
              >
                Add
              </Button>
            </div>
            {sections[section.key].map((entry, index) => (
              <div key={`${section.key}-${index}`} className="space-y-2 rounded border border-[var(--color-border)] p-3">
                {section.fields.map((field) => (
                  <Field key={field.key} id={`${section.key}-${index}-${field.key}`} label={field.label}>
                    <Input
                      id={`${section.key}-${index}-${field.key}`}
                      value={entry[field.key] ?? ""}
                      onChange={(event) =>
                        setSections((current) => {
                          const list = current[section.key].map((item, itemIndex) =>
                            itemIndex === index ? { ...item, [field.key]: event.target.value } : item,
                          )
                          return { ...current, [section.key]: list }
                        })
                      }
                    />
                  </Field>
                ))}
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="secondary" onClick={() => move(section.key, index, -1)}>
                    Move up
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => move(section.key, index, 1)}>
                    Move down
                  </Button>
                  <Button
                    type="button"
                    variant="danger"
                    onClick={() =>
                      setSections((current) => ({
                        ...current,
                        [section.key]: current[section.key].filter((_, itemIndex) => itemIndex !== index),
                      }))
                    }
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ))}
          </section>
        ))}
        <div className="flex flex-wrap gap-2">
          <Button type="button" loading={busy} onClick={() => void save()}>
            Save CV
          </Button>
          <Button type="button" variant="secondary" onClick={() => void act("export")}>
            Export PDF
          </Button>
          <Button type="button" variant="secondary" onClick={() => void act("default")}>
            Mark as default
          </Button>
          <Button type="button" variant="secondary" onClick={() => setConfirmAttach(true)}>
            Attach to profile
          </Button>
        </div>
      </div>
      <CvPreview title={title} template={template} sections={previewSections} />
      <ConfirmDialog
        open={confirmAttach}
        title="Attach default CV"
        confirmLabel="Attach"
        onCancel={() => setConfirmAttach(false)}
        onConfirm={() => {
          setConfirmAttach(false)
          void act("attach")
        }}
      >
        Export the default CV first, then attach that PDF to your profile.
      </ConfirmDialog>
    </div>
  )
}
