"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Select, Textarea } from "@/ui/field"
import { FileUpload } from "@/ui/file-upload"
import { uploadPortalFile } from "@/ui/upload-file"

export const ClinicSubmitForm = ({
  cvs,
}: {
  cvs: { id: string; title: string }[]
}) => {
  const router = useRouter()
  const [error, setError] = useState("")
  const [file, setFile] = useState<File | null>(null)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    const form = new FormData(event.currentTarget)
    try {
      const documentId = file ? await uploadPortalFile(file, "cv") : undefined
      const response = await fetch("/api/clinic", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          cvId: String(form.get("cvId") ?? "") || undefined,
          documentId,
          note: String(form.get("note") ?? ""),
        }),
      })
      const body = (await response.json()) as { id?: string; error?: string }
      if (!response.ok) {
        setError(body.error ?? "The CV could not be submitted")
        return
      }
      router.push(body.id ? `/cv-clinic/${body.id}` : "/cv-clinic")
      router.refresh()
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "The CV could not be submitted")
    }
  }

  return (
    <form className="grid max-w-xl gap-4" onSubmit={(event) => void submit(event)}>
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field id="cvId" label="Generated CV">
        <Select id="cvId" name="cvId" defaultValue="">
          <option value="">Choose a saved CV, or upload a file</option>
          {cvs.map((cv) => (
            <option key={cv.id} value={cv.id}>
              {cv.title}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="clinic-file" label="Or upload a CV">
        <FileUpload id="clinic-file" accept=".pdf,.docx,application/pdf" onFileChange={setFile} />
      </Field>
      <Field id="note" label="Note for the reviewer">
        <Textarea id="note" name="note" />
      </Field>
      <Button type="submit">Submit for review</Button>
    </form>
  )
}
