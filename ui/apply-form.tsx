"use client"

import { useMemo, useState, type FormEvent } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select, Textarea } from "@/ui/field"
import { FileUpload } from "@/ui/file-upload"
import { uploadPortalFile } from "@/ui/upload-file"

type Question = {
  id: string
  prompt: string
  questionType: string
  options: unknown
  required: boolean
}

type Preview = {
  listing: { id: string; title: string }
  questions: Question[]
  profile: {
    fullName: string
    department: string | null
    completeness: number
    missing: string[]
    cvDocumentId: string | null
  }
  eligibility: { eligible: boolean; reasons: string[] }
  gates: {
    verified: boolean
    profileComplete: boolean
    eligible: boolean
    listingOpen: boolean
    deadlineOpen: boolean
    duplicate: boolean
  }
  existingApplicationId: string | null
}

export const ApplyForm = ({ opportunityId }: { opportunityId: string }) => {
  const [preview, setPreview] = useState<Preview | null>(null)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [files, setFiles] = useState<Record<string, string>>({})

  const blocked = useMemo(() => {
    if (!preview) return ""
    if (preview.existingApplicationId) return "You already applied. Open your application to follow status."
    if (!preview.gates.verified) return "Account verification is required before applying."
    if (!preview.gates.profileComplete) {
      return `Complete your profile before applying. Missing: ${preview.profile.missing.join(", ")}.`
    }
    if (!preview.gates.eligible) return preview.eligibility.reasons.join(" ")
    if (!preview.gates.listingOpen) return "This listing is not open for applications."
    if (!preview.gates.deadlineOpen) return "The application deadline has passed."
    return ""
  }, [preview])

  const loadPreview = async () => {
    setError("")
    const response = await fetch(`/api/applications?preview=${opportunityId}`)
    const body = (await response.json()) as Preview & { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not load the application form")
      return
    }
    setPreview(body)
  }

  const uploadFile = async (questionId: string, file: File) => {
    const documentId = await uploadPortalFile(file, "application_file")
    setFiles((current) => ({ ...current, [questionId]: documentId }))
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    if (!preview || blocked) return
    const payload = preview.questions.map((question) => ({
      questionId: question.id,
      answerText: answers[question.id],
      documentId: files[question.id],
    }))
    const response = await fetch("/api/applications", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ opportunityId, answers: payload }),
    })
    const body = (await response.json()) as { id?: string; error?: string }
    if (!response.ok) {
      setError(body.error ?? "Application could not be submitted")
      return
    }
    setMessage("Application submitted. You will also receive a confirmation notice.")
  }

  if (!preview) {
    return (
      <div className="mt-8 space-y-3">
        {error ? <Alert tone="error">{error}</Alert> : null}
        <Button type="button" onClick={() => void loadPreview()}>
          Review profile and apply
        </Button>
      </div>
    )
  }

  return (
    <form className="mt-8 space-y-4" onSubmit={(event) => void submit(event)}>
      <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold">
        Review and apply
      </h2>
      <p>
        {preview.profile.fullName} · {preview.profile.department ?? "Department not set"} ·{" "}
        {preview.profile.completeness}% complete
      </p>
      {blocked ? <Alert tone="error">{blocked}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      {message ? <Alert tone="success">{message}</Alert> : null}
      {preview.profile.cvDocumentId ? (
        <p>
          Default CV is attached to your profile and will be included with this application.{" "}
          <a className="underline" href={`/api/files/${preview.profile.cvDocumentId}/content`}>
            Download CV
          </a>
        </p>
      ) : (
        <p className="type-help">No default CV is attached. Build one in the CV builder, export it, and attach it to your profile.</p>
      )}
      {preview.existingApplicationId ? (
        <Button href={`/applications/${preview.existingApplicationId}`} variant="secondary">
          Open existing application
        </Button>
      ) : null}
      {preview.questions.map((question) => {
        const options = Array.isArray(question.options)
          ? question.options.map((option) => String(option))
          : typeof question.options === "string"
            ? question.options.split(",").map((option) => option.trim()).filter(Boolean)
            : []
        return (
          <Field key={question.id} id={question.id} label={question.prompt}>
            {question.questionType === "long_text" ? (
              <Textarea
                id={question.id}
                required={question.required}
                value={answers[question.id] ?? ""}
                onChange={(event) =>
                  setAnswers((current) => ({ ...current, [question.id]: event.target.value }))
                }
              />
            ) : question.questionType === "file" ? (
              <FileUpload
                id={question.id}
                accept=".pdf,.doc,.docx,application/pdf"
                required={question.required}
                showEmptyHint={false}
                onFileChange={(file) => {
                  if (file) void uploadFile(question.id, file).catch((uploadError: unknown) => {
                    setError(uploadError instanceof Error ? uploadError.message : "Upload failed")
                  })
                }}
              />
            ) : question.questionType === "yes_no" ? (
              <Select
                id={question.id}
                required={question.required}
                value={answers[question.id] ?? ""}
                onChange={(event) =>
                  setAnswers((current) => ({ ...current, [question.id]: event.target.value }))
                }
              >
                <option value="">Select an answer</option>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </Select>
            ) : question.questionType === "dropdown" || question.questionType === "multiple_choice" ? (
              <Select
                id={question.id}
                required={question.required}
                value={answers[question.id] ?? ""}
                onChange={(event) =>
                  setAnswers((current) => ({ ...current, [question.id]: event.target.value }))
                }
              >
                <option value="">Select an answer</option>
                {options.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
            ) : (
              <Input
                id={question.id}
                required={question.required}
                value={answers[question.id] ?? ""}
                onChange={(event) =>
                  setAnswers((current) => ({ ...current, [question.id]: event.target.value }))
                }
              />
            )}
          </Field>
        )
      })}
      <Button type="submit" disabled={Boolean(blocked) || Boolean(message)}>
        Submit application
      </Button>
    </form>
  )
}
