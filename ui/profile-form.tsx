"use client"

import { useState, type FormEvent } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Textarea } from "@/ui/field"

type ProfileFormProps = {
  role: "student" | "alumni"
  departments: string[]
  levels: string[]
  initial: {
    phone: string | null
    address: string | null
    programme: string | null
    department: string | null
    level: string | null
    graduationYear: number | null
    qualification: string | null
    matricNumber: string | null
    cgpa: string | null
    skills: string[]
    interests: string[]
    careerObjectives: string | null
    biography: string | null
    completeness: number
    missing: string[]
  }
}

export const ProfileForm = ({ role, departments, levels, initial }: ProfileFormProps) => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [missing, setMissing] = useState(initial.missing)
  const [completeness, setCompleteness] = useState(initial.completeness)

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const form = new FormData(event.currentTarget)
    const response = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        phone: form.get("phone"),
        address: form.get("address"),
        programme: form.get("programme"),
        department: form.get("department"),
        level: form.get("level") || undefined,
        graduationYear: form.get("graduationYear")
          ? Number(form.get("graduationYear"))
          : undefined,
        qualification: form.get("qualification"),
        matricNumber: form.get("matricNumber"),
        cgpa: form.get("cgpa") ? Number(form.get("cgpa")) : null,
        skills: String(form.get("skills") ?? "")
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        interests: String(form.get("interests") ?? "")
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        careerObjectives: form.get("careerObjectives"),
        biography: form.get("biography"),
      }),
    })
    const body = (await response.json()) as {
      error?: string
      missing?: string[]
      completeness?: number
    }
    if (!response.ok) {
      setError(body.error ?? "Profile could not be saved")
      return
    }
    setMissing(body.missing ?? [])
    setCompleteness(body.completeness ?? 0)
    setMessage("Profile saved.")
  }

  const upload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    const file = (event.currentTarget.elements.namedItem("cv") as HTMLInputElement).files?.[0]
    if (!file) return
    const grantResponse = await fetch("/api/files/sign-upload", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        filename: file.name,
        contentType: file.type || "application/pdf",
        byteSize: file.size,
        purpose: "cv",
      }),
    })
    const grant = (await grantResponse.json()) as {
      error?: string
      documentId?: string
      upload?: { url: string; headers: Record<string, string> }
    }
    if (!grantResponse.ok || !grant.documentId || !grant.upload) {
      setError(grant.error ?? "CV upload could not start")
      return
    }
    await fetch(grant.upload.url, { method: "PUT", headers: grant.upload.headers, body: file })
    const complete = await fetch("/api/files/complete", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ documentId: grant.documentId }),
    })
    if (!complete.ok) {
      setError("CV failed validation")
      return
    }
    const attached = await fetch("/api/profile/documents", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ documentId: grant.documentId, kind: "cv" }),
    })
    const body = (await attached.json()) as {
      error?: string
      missing?: string[]
      completeness?: number
    }
    if (!attached.ok) {
      setError(body.error ?? "CV could not be attached")
      return
    }
    setMissing(body.missing ?? [])
    setCompleteness(body.completeness ?? completeness)
    setMessage("CV saved.")
  }

  return (
    <div className="space-y-6">
      <p>
        Completeness: {completeness}%.{" "}
        {missing.length > 0 ? `Missing: ${missing.join(", ")}.` : "Required items are complete."}
      </p>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <form className="grid max-w-2xl gap-4" onSubmit={save}>
        <Field id="phone" label="Phone">
          <Input id="phone" name="phone" defaultValue={initial.phone ?? ""} />
        </Field>
        <Field id="address" label="Address">
          <Input id="address" name="address" defaultValue={initial.address ?? ""} />
        </Field>
        <Field id="programme" label="Programme">
          <Input id="programme" name="programme" defaultValue={initial.programme ?? ""} />
        </Field>
        <Field id="department" label="Department">
          <select
            id="department"
            name="department"
            defaultValue={initial.department ?? departments[0]}
            className="min-h-11 w-full rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] px-3"
          >
            {departments.map((department) => (
              <option key={department} value={department}>
                {department}
              </option>
            ))}
          </select>
        </Field>
        {role === "student" ? (
          <Field id="level" label="Level">
            <select
              id="level"
              name="level"
              defaultValue={initial.level ?? levels[0]}
              className="min-h-11 w-full rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] px-3"
            >
              {levels.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </Field>
        ) : (
          <Field id="graduationYear" label="Graduation year">
            <Input
              id="graduationYear"
              name="graduationYear"
              type="number"
              defaultValue={initial.graduationYear ?? ""}
            />
          </Field>
        )}
        <Field id="qualification" label="Qualification">
          <Input id="qualification" name="qualification" defaultValue={initial.qualification ?? ""} />
        </Field>
        <Field id="matricNumber" label="Matric number">
          <Input id="matricNumber" name="matricNumber" defaultValue={initial.matricNumber ?? ""} />
        </Field>
        <Field id="cgpa" label="CGPA" hint="Optional. Used for eligibility when present.">
          <Input id="cgpa" name="cgpa" defaultValue={initial.cgpa ?? ""} />
        </Field>
        <Field id="skills" label="Skills" hint="Comma-separated.">
          <Input id="skills" name="skills" defaultValue={initial.skills.join(", ")} />
        </Field>
        <Field id="interests" label="Interests" hint="Comma-separated.">
          <Input id="interests" name="interests" defaultValue={initial.interests.join(", ")} />
        </Field>
        <Field id="careerObjectives" label="Career objectives">
          <Textarea
            id="careerObjectives"
            name="careerObjectives"
            defaultValue={initial.careerObjectives ?? ""}
          />
        </Field>
        <Field id="biography" label="Biography">
          <Textarea id="biography" name="biography" defaultValue={initial.biography ?? ""} />
        </Field>
        <Button type="submit">Save profile</Button>
      </form>
      <form className="max-w-md space-y-3" onSubmit={upload}>
        <Field id="cv" label="CV" hint="PDF or DOCX. Uploading replaces the current CV.">
          <Input id="cv" name="cv" type="file" accept=".pdf,.docx,application/pdf" required />
        </Field>
        <Button type="submit" variant="secondary">
          Upload CV
        </Button>
      </form>
    </div>
  )
}
