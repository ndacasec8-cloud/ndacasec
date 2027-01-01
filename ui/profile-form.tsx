"use client"

import { useState, type FormEvent } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Textarea } from "@/ui/field"
import { uploadPortalFile } from "@/ui/upload-file"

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
    academicStatus: string | null
    graduationYear: number | null
    documents?: { id: string; kind: string; filename: string }[]
    qualification: string | null
    matricNumber: string | null
    cgpa: string | null
    skills: string[]
    interests: string[]
    careerObjectives: string | null
    biography: string | null
    completeness: number
    missing: string[]
    cvDocumentId: string | null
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
        academicStatus: form.get("academicStatus") || undefined,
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

  const upload = async (event: FormEvent<HTMLFormElement>, kind: string, purpose: string) => {
    event.preventDefault()
    setError("")
    const file = (event.currentTarget.elements.namedItem(kind) as HTMLInputElement).files?.[0]
    if (!file) return
    let documentId = ""
    try {
      documentId = await uploadPortalFile(file, purpose)
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Upload failed")
      return
    }
    const attached = await fetch("/api/profile/documents", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ documentId, kind }),
    })
    const body = (await attached.json()) as {
      error?: string
      missing?: string[]
      completeness?: number
    }
    if (!attached.ok) {
      setError(body.error ?? "Document could not be attached")
      return
    }
    setMissing(body.missing ?? [])
    setCompleteness(body.completeness ?? completeness)
    setMessage("Document saved.")
  }

  return (
    <div className="space-y-6">
      <p>
        Completeness: {completeness}%.{" "}
        {missing.length > 0 ? `Missing: ${missing.join(", ")}.` : "Required items are complete."}
      </p>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      {initial.cvDocumentId ? (
        <p>
          <a className="underline" href={`/api/files/${initial.cvDocumentId}/content`}>
            Download current CV
          </a>
        </p>
      ) : null}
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
          <>
            <Field id="academicStatus" label="Academic status">
              <select
                id="academicStatus"
                name="academicStatus"
                defaultValue={initial.academicStatus ?? "current_student"}
                className="min-h-11 w-full rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] px-3"
              >
                <option value="current_student">Current student</option>
                <option value="graduated">Graduated</option>
              </select>
            </Field>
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
            <Field id="graduationYear" label="Graduation year">
              <Input
                id="graduationYear"
                name="graduationYear"
                type="number"
                defaultValue={initial.graduationYear ?? ""}
              />
            </Field>
          </>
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
      <form className="max-w-md space-y-3" onSubmit={(event) => void upload(event, "cv", "cv")}>
        <Field id="cv" label="CV" hint="PDF or DOCX. Uploading replaces the current CV.">
          <Input id="cv" name="cv" type="file" accept=".pdf,.docx,application/pdf" required />
        </Field>
        <Button type="submit" variant="secondary">
          Upload CV
        </Button>
      </form>
      <form
        className="max-w-md space-y-3"
        onSubmit={(event) => void upload(event, "passport_photo", "passport_photo")}
      >
        <Field id="passport_photo" label="Passport photo" hint="JPEG, PNG, or WebP.">
          <Input id="passport_photo" name="passport_photo" type="file" accept="image/jpeg,image/png,image/webp" required />
        </Field>
        <Button type="submit" variant="secondary">
          Upload passport photo
        </Button>
      </form>
      {role === "student" ? (
        <>
          <form
            className="max-w-md space-y-3"
            onSubmit={(event) => void upload(event, "student_id", "student_id")}
          >
            <Field id="student_id" label="Student ID or admission letter" hint="PDF or DOCX.">
              <Input id="student_id" name="student_id" type="file" accept=".pdf,.docx,application/pdf" required />
            </Field>
            <Button type="submit" variant="secondary">
              Upload student ID
            </Button>
          </form>
          <form
            className="max-w-md space-y-3"
            onSubmit={(event) => void upload(event, "graduation_proof", "graduation_proof")}
          >
            <Field
              id="graduation_proof"
              label="Certificate or statement of result"
              hint="Required when academic status is graduated."
            >
              <Input id="graduation_proof" name="graduation_proof" type="file" accept=".pdf,.docx,application/pdf" />
            </Field>
            <Button type="submit" variant="secondary">
              Upload graduation proof
            </Button>
          </form>
        </>
      ) : (
        <form
          className="max-w-md space-y-3"
          onSubmit={(event) => void upload(event, "graduation_proof", "graduation_proof")}
        >
          <Field id="graduation_proof" label="Certificate or statement of result" hint="PDF or DOCX.">
            <Input id="graduation_proof" name="graduation_proof" type="file" accept=".pdf,.docx,application/pdf" required />
          </Field>
          <Button type="submit" variant="secondary">
            Upload graduation proof
          </Button>
        </form>
      )}
    </div>
  )
}
