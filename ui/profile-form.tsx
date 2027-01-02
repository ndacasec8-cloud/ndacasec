"use client"

import { useMemo, useState, type FormEvent } from "react"
import { departmentsForFaculty, type FacultyConfig } from "@/school/campus"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Textarea } from "@/ui/field"
import { ProfileProgress } from "@/ui/profile-progress"
import { studentFieldVisibility, type ProfileCopy } from "@/ui/profile-fields"
import { SectionCard } from "@/ui/section-card"
import { uploadPortalFile } from "@/ui/upload-file"
import { ConfirmDialog } from "@/ui/confirm-dialog"
import { UploadRow } from "@/ui/upload-row"

type ProfileState = {
  phone: string | null
  address: string | null
  programme: string | null
  faculty: string | null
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
  checklist: { key: string; done: boolean }[]
  cvDocumentId: string | null
}

type ProfileFormProps = {
  role: "student" | "alumni"
  faculties: FacultyConfig[]
  departments: string[]
  levels: string[]
  copy: ProfileCopy
  initial: ProfileState
}

const selectClass =
  "min-h-11 w-full rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] px-3"

export const ProfileForm = ({ role, faculties, levels, copy, initial }: ProfileFormProps) => {
  const [profile, setProfile] = useState(initial)
  const [academicStatus, setAcademicStatus] = useState(initial.academicStatus ?? "current_student")
  const [faculty, setFaculty] = useState(initial.faculty ?? "")
  const [department, setDepartment] = useState(initial.department ?? "")
  const availableDepartments = departmentsForFaculty(faculties, faculty || null)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [removingId, setRemovingId] = useState<string | null>(null)
  const visibility = studentFieldVisibility(role === "alumni" ? "graduated" : academicStatus)

  const documentFor = (kind: string) => profile.documents?.find((row) => row.kind === kind)

  const applyProfile = (body: ProfileState) => {
    setProfile(body)
    if (body.academicStatus) setAcademicStatus(body.academicStatus)
    setFaculty(body.faculty ?? "")
    setDepartment(body.department ?? "")
  }

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const form = new FormData(event.currentTarget)
    const payload: Record<string, unknown> = {}
    for (const [key, value] of form.entries()) {
      if (key === "skills" || key === "interests") {
        payload[key] = String(value)
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
      } else if (key === "graduationYear") {
        payload[key] = value ? Number(value) : undefined
      } else if (key === "cgpa") {
        payload[key] = value ? Number(value) : null
      } else {
        payload[key] = value
      }
    }
    const response = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    })
    const body = (await response.json()) as ProfileState & { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Profile could not be saved")
      return
    }
    applyProfile(body)
    setMessage("Profile saved.")
    const next = new URLSearchParams(window.location.search).get("next")
    if (body.completeness >= 100 && next && next.startsWith("/") && !next.startsWith("//")) {
      window.location.assign(next)
    }
  }

  const upload = async (event: FormEvent<HTMLFormElement>, kind: string, purpose: string) => {
    event.preventDefault()
    setError("")
    setMessage("")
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
    const body = (await attached.json()) as ProfileState & { error?: string }
    if (!attached.ok) {
      setError(body.error ?? "Document could not be attached")
      return
    }
    applyProfile(body)
    setMessage("Document saved.")
  }

  const removeDocument = async (documentId: string) => {
    setError("")
    setMessage("")
    const removed = await fetch(`/api/profile/documents?documentId=${encodeURIComponent(documentId)}`, { method: "DELETE" })
    const body = (await removed.json()) as { error?: string }
    if (!removed.ok) {
      setError(body.error ?? "Document could not be removed")
      return
    }
    const refreshed = await fetch("/api/profile")
    const profileBody = (await refreshed.json()) as ProfileState & { error?: string }
    if (!refreshed.ok) {
      setError(profileBody.error ?? "Document was removed, but the profile could not be reloaded")
      return
    }
    applyProfile(profileBody)
    setMessage("Document removed.")
  }

  const uploads = useMemo(() => {
    const items = [
      { kind: "passport_photo", purpose: "passport_photo", accept: "image/jpeg,image/png,image/webp" },
      { kind: "cv", purpose: "cv", accept: ".pdf,.docx,application/pdf" },
    ]
    if (role === "alumni" || visibility.graduateDocuments) {
      items.push({
        kind: "graduation_proof",
        purpose: "graduation_proof",
        accept: ".pdf,.docx,application/pdf",
      })
    } else if (visibility.studentId) {
      items.push({ kind: "student_id", purpose: "student_id", accept: ".pdf,.docx,application/pdf" })
    }
    return items
  }, [role, visibility.graduateDocuments, visibility.studentId])

  return (
    <div className="space-y-6">
      <ProfileProgress completeness={profile.completeness} checklist={profile.checklist} copy={copy} />

      <SectionCard title={copy.personalSection}>
        <form className="grid gap-4 md:grid-cols-2" onSubmit={save}>
          <Field id="phone" label={copy.labels.phone ?? "Phone"}>
            <Input id="phone" name="phone" defaultValue={profile.phone ?? ""} />
          </Field>
          <Field id="address" label={copy.labels.address ?? "Address"}>
            <Input id="address" name="address" defaultValue={profile.address ?? ""} />
          </Field>
          <div className="md:col-span-2">
            <Button type="submit">{copy.save}</Button>
          </div>
        </form>
      </SectionCard>

      <SectionCard title={copy.academicSection}>
        <form className="grid gap-4 md:grid-cols-2" onSubmit={save}>
          {role === "student" ? (
            <Field id="academicStatus" label={copy.labels.academicStatus ?? "Academic status"}>
              <select
                id="academicStatus"
                name="academicStatus"
                value={academicStatus}
                onChange={(event) => setAcademicStatus(event.target.value)}
                className={selectClass}
              >
                <option value="current_student">{copy.currentStudent}</option>
                <option value="graduated">{copy.graduated}</option>
              </select>
            </Field>
          ) : null}
          <Field id="matricNumber" label={copy.labels.matricNumber ?? "Matric number"}>
            <Input id="matricNumber" name="matricNumber" defaultValue={profile.matricNumber ?? ""} />
          </Field>
          <Field id="programme" label={copy.labels.programme ?? "Programme"}>
            <Input id="programme" name="programme" defaultValue={profile.programme ?? ""} />
          </Field>
          <Field id="faculty" label={copy.labels.faculty ?? "Faculty"}>
            <select
              id="faculty"
              name="faculty"
              value={faculty}
              onChange={(event) => {
                const next = event.target.value
                setFaculty(next)
                if (!departmentsForFaculty(faculties, next).includes(department)) setDepartment("")
              }}
              className={selectClass}
            >
              <option value="">{copy.selectPrompt}</option>
              {faculties.map((item) => (
                <option key={item.name} value={item.name}>
                  {item.name}
                </option>
              ))}
            </select>
          </Field>
          <Field id="department" label={copy.labels.department ?? "Department"}>
            <select
              id="department"
              name="department"
              value={department}
              onChange={(event) => setDepartment(event.target.value)}
              className={selectClass}
              disabled={!faculty}
            >
              <option value="">{copy.selectPrompt}</option>
              {availableDepartments.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
          {role === "student" && visibility.level ? (
            <Field id="level" label={copy.labels.level ?? "Level"}>
              <select
                id="level"
                name="level"
                defaultValue={profile.level ?? ""}
                className={selectClass}
              >
                <option value="">{copy.selectPrompt}</option>
                {levels.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}
          {role === "alumni" || visibility.graduationYear ? (
            <Field id="graduationYear" label={copy.labels.graduationYear ?? "Graduation year"}>
              <Input
                id="graduationYear"
                name="graduationYear"
                type="number"
                defaultValue={profile.graduationYear ?? ""}
              />
            </Field>
          ) : null}
          <Field id="qualification" label={copy.labels.qualification ?? "Qualification"}>
            <Input id="qualification" name="qualification" defaultValue={profile.qualification ?? ""} />
          </Field>
          <Field id="cgpa" label={copy.labels.cgpa ?? "CGPA"} hint={copy.cgpaHint}>
            <Input id="cgpa" name="cgpa" defaultValue={profile.cgpa ?? ""} />
          </Field>
          {role === "student" && visibility.graduationYear ? (
            <p className="md:col-span-2 type-help">{copy.graduateNote}</p>
          ) : null}
          <div className="md:col-span-2">
            <Button type="submit">{copy.save}</Button>
          </div>
        </form>
      </SectionCard>

      <SectionCard title={copy.careerSection}>
        <form className="grid gap-4 md:grid-cols-2" onSubmit={save}>
          <div className="md:col-span-2">
            <Field id="careerObjectives" label={copy.labels.careerObjectives ?? "Career objectives"}>
              <Textarea
                id="careerObjectives"
                name="careerObjectives"
                defaultValue={profile.careerObjectives ?? ""}
              />
            </Field>
          </div>
          <Field id="skills" label={copy.labels.skills ?? "Skills"} hint={copy.listHint}>
            <Input id="skills" name="skills" defaultValue={profile.skills.join(", ")} />
          </Field>
          <Field id="interests" label={copy.labels.interests ?? "Interests"} hint={copy.listHint}>
            <Input id="interests" name="interests" defaultValue={profile.interests.join(", ")} />
          </Field>
          <div className="md:col-span-2">
            <Field id="biography" label={copy.labels.biography ?? "Biography"}>
              <Textarea id="biography" name="biography" defaultValue={profile.biography ?? ""} />
            </Field>
          </div>
          <div className="md:col-span-2">
            <Button type="submit">{copy.save}</Button>
          </div>
        </form>
      </SectionCard>

      <SectionCard title={copy.documentsSection}>
        <div className="space-y-4">
          {uploads.map((item) => {
            const current = documentFor(item.kind)
            return (
              <UploadRow
                key={item.kind}
                kind={item.kind}
                accept={item.accept}
                current={current ? { id: current.id, filename: current.filename } : null}
                copy={copy}
                onSubmit={(event) => upload(event, item.kind, item.purpose)}
                onRemove={current ? () => setRemovingId(current.id) : undefined}
              />
            )
          })}
        </div>
      </SectionCard>

      <ConfirmDialog
        open={Boolean(removingId)}
        title="Remove this document?"
        confirmLabel="Remove"
        tone="danger"
        onCancel={() => setRemovingId(null)}
        onConfirm={() => {
          const id = removingId
          setRemovingId(null)
          if (id) void removeDocument(id)
        }}
      >
        The file is removed from this profile. You can upload it again later.
      </ConfirmDialog>

      <div className="sticky bottom-4 z-10" aria-live="polite">
        {message ? <Alert tone="success">{message}</Alert> : null}
        {error ? <Alert tone="error">{error}</Alert> : null}
      </div>
    </div>
  )
}
