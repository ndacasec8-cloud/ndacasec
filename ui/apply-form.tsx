"use client"

import { useMemo, useState, type FormEvent } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Textarea } from "@/ui/field"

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
    const grantResponse = await fetch("/api/files/sign-upload", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        filename: file.name,
        contentType: file.type,
        byteSize: file.size,
        purpose: "application_file",
      }),
    })
    const grant = (await grantResponse.json()) as {
      documentId?: string
      upload?: { url: string; headers: Record<string, string> }
      error?: string
    }
    if (!grantResponse.ok || !grant.documentId || !grant.upload) {
      throw new Error(grant.error ?? "Upload could not start")
    }
    const put = await fetch(grant.upload.url, {
      method: "PUT",
      headers: grant.upload.headers,
      body: file,
    })
    if (!put.ok) throw new Error("Upload failed")
    const complete = await fetch("/api/files/complete", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ documentId: grant.documentId }),
    })
    if (!complete.ok) throw new Error("Upload could not be completed")
    setFiles((current) => ({ ...current, [questionId]: grant.documentId! }))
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
      {preview.existingApplicationId ? (
        <Button href={`/applications/${preview.existingApplicationId}`} variant="secondary">
          Open existing application
        </Button>
      ) : null}
      {preview.questions.map((question) => (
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
            <Input
              id={question.id}
              type="file"
              required={question.required}
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void uploadFile(question.id, file).catch((uploadError: unknown) => {
                  setError(uploadError instanceof Error ? uploadError.message : "Upload failed")
                })
              }}
            />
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
      ))}
      <Button type="submit" disabled={Boolean(blocked) || Boolean(message)}>
        Submit application
      </Button>
    </form>
  )
}
