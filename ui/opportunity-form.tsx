"use client"

import { useState, type FormEvent } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select, Textarea } from "@/ui/field"
import { EligibilityFields } from "@/ui/eligibility-fields"
import { OpportunityImageField } from "@/ui/opportunity-image-field"
import type { FacultyConfig } from "@/school/campus"

const QUESTION_TYPES = [
  ["text", "Short answer"],
  ["long_text", "Long answer"],
  ["yes_no", "Yes or no"],
  ["dropdown", "Dropdown"],
  ["multiple_choice", "Multiple choice"],
  ["file", "File"],
] as const

type QuestionDraft = {
  prompt: string
  questionType: string
  options: string
  required: boolean
}

export type OpportunityFormInitial = {
  id: string
  categorySlug: string
  title: string
  description: string
  requirements: string
  qualifications: string
  location: string
  applicationInstructions: string
  salaryText?: string | null
  deadline: string
  eligibility?: Record<string, unknown>
  questions?: {
    prompt: string
    questionType: string
    options?: string[] | unknown
    required?: boolean
  }[]
}

const splitList = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)

const joinList = (value: unknown) =>
  Array.isArray(value) ? value.map((item) => String(item)).join(", ") : ""

const stringList = (value: unknown) =>
  Array.isArray(value) ? value.map((item) => String(item)).filter(Boolean) : []

const toDatetimeLocal = (value: string) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  const pad = (part: number) => String(part).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export const OpportunityForm = ({
  disabledReason,
  faculties,
  initial,
}: {
  disabledReason?: string
  faculties: FacultyConfig[]
  initial?: OpportunityFormInitial
}) => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [savedId, setSavedId] = useState(initial?.id ?? "")
  const [questions, setQuestions] = useState<QuestionDraft[]>(
    (initial?.questions ?? []).map((question) => ({
      prompt: question.prompt,
      questionType: question.questionType,
      options: joinList(question.options),
      required: question.required ?? true,
    })),
  )
  const eligibility = (initial?.eligibility ?? {}) as {
    faculties?: string[]
    departments?: string[]
    levels?: string[]
    minCgpa?: number
    graduationYear?: number
  }
  const [eligibleFaculties, setEligibleFaculties] = useState<string[]>(stringList(eligibility.faculties))
  const [eligibleDepartments, setEligibleDepartments] = useState<string[]>(stringList(eligibility.departments))

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (disabledReason) {
      setError(disabledReason)
      return
    }
    setError("")
    setMessage("")
    const form = new FormData(event.currentTarget)
    const levels = splitList(String(form.get("levels") ?? ""))
    const minCgpa = String(form.get("minCgpa") ?? "").trim()
    const graduationYear = String(form.get("graduationYear") ?? "").trim()
    const payload = {
      categorySlug: String(form.get("categorySlug") ?? ""),
      title: String(form.get("title") ?? ""),
      description: String(form.get("description") ?? ""),
      requirements: String(form.get("requirements") ?? ""),
      qualifications: String(form.get("qualifications") ?? ""),
      location: String(form.get("location") ?? ""),
      applicationInstructions: String(form.get("applicationInstructions") ?? ""),
      salaryText: String(form.get("salaryText") ?? "") || undefined,
      deadline: new Date(String(form.get("deadline") ?? "")).toISOString(),
      eligibility: {
        ...(eligibleFaculties.length ? { faculties: eligibleFaculties } : {}),
        ...(eligibleDepartments.length ? { departments: eligibleDepartments } : {}),
        ...(levels.length ? { levels } : {}),
        ...(minCgpa ? { minCgpa: Number(minCgpa) } : {}),
        ...(graduationYear ? { graduationYear: Number(graduationYear) } : {}),
      },
      questions: questions
        .filter((question) => question.prompt.trim())
        .map((question) => ({
          prompt: question.prompt.trim(),
          questionType: question.questionType,
          options: splitList(question.options),
          required: question.required,
        })),
    }
    if (initial) {
      const updated = await fetch(`/api/opportunities/${initial.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "update", ...payload }),
      })
      const updatedBody = (await updated.json()) as { error?: string }
      if (!updated.ok) {
        setError(updatedBody.error ?? "Listing could not be saved")
        return
      }
      setMessage("Listing saved.")
      return
    }
    const created = await fetch("/api/opportunities", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    })
    const body = (await created.json()) as { id?: string; error?: string }
    if (!created.ok || !body.id) {
      setError(body.error ?? "Listing could not be created")
      return
    }
    const submitted = await fetch(`/api/opportunities/${body.id}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "submit" }),
    })
    const submittedBody = (await submitted.json()) as { error?: string; status?: string }
    if (!submitted.ok) {
      setError(submittedBody.error ?? "Listing could not be submitted")
      return
    }
    setSavedId(body.id)
    setMessage(`Listing submitted. Status: ${submittedBody.status ?? "pending review"}. You can add an image below.`)
  }

  if (disabledReason) {
    return <Alert>{disabledReason}</Alert>
  }

  return (
    <form className="mt-6 grid max-w-2xl gap-4" onSubmit={(event) => void submit(event)}>
      {savedId ? <OpportunityImageField opportunityId={savedId} /> : <p className="type-help">Save the listing first, then add an image.</p>}
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field id="title" label="Title" required>
        <Input id="title" name="title" required aria-required="true" defaultValue={initial?.title ?? ""} />
      </Field>
      <Field id="categorySlug" label="Category" required hint="Choose the type that best describes this opening.">
        <Select
          id="categorySlug"
          name="categorySlug"
          defaultValue={initial?.categorySlug ?? "employment"}
          required
          aria-required="true"
        >
          <option value="employment">Employment</option>
          <option value="graduate-programme">Graduate Programme</option>
          <option value="internship">Internship</option>
          <option value="trainee-placement">Trainee Placement</option>
          <option value="service-placement">Service Placement</option>
          <option value="scholarship">Scholarship</option>
        </Select>
      </Field>
      <Field id="description" label="Description" required>
        <Textarea id="description" name="description" required aria-required="true" defaultValue={initial?.description ?? ""} />
      </Field>
      <Field id="requirements" label="Requirements" required>
        <Textarea id="requirements" name="requirements" required aria-required="true" defaultValue={initial?.requirements ?? ""} />
      </Field>
      <Field id="qualifications" label="Qualifications" required>
        <Textarea id="qualifications" name="qualifications" required aria-required="true" defaultValue={initial?.qualifications ?? ""} />
      </Field>
      <Field id="location" label="Location" required>
        <Input id="location" name="location" required aria-required="true" defaultValue={initial?.location ?? ""} />
      </Field>
      <Field id="salaryText" label="Pay" hint="Optional. Leave blank if you do not want to show pay.">
        <Input id="salaryText" name="salaryText" defaultValue={initial?.salaryText ?? ""} />
      </Field>
      <Field id="applicationInstructions" label="How to apply" required>
        <Textarea
          id="applicationInstructions"
          name="applicationInstructions"
          required
          aria-required="true"
          defaultValue={initial?.applicationInstructions ?? ""}
        />
      </Field>
      <Field id="deadline" label="Deadline" required>
        <Input
          id="deadline"
          name="deadline"
          type="datetime-local"
          required
          aria-required="true"
          defaultValue={initial?.deadline ? toDatetimeLocal(initial.deadline) : ""}
        />
      </Field>
      <fieldset className="grid gap-4 rounded border border-[var(--color-border)] p-4">
        <legend className="px-1 text-sm font-semibold text-[var(--color-heading)]">Who can apply</legend>
        <p className="type-help">Leave these blank to keep the opening open to every eligible applicant.</p>
        <EligibilityFields
          faculties={faculties}
          selectedFaculties={eligibleFaculties}
          selectedDepartments={eligibleDepartments}
          onFacultiesChange={setEligibleFaculties}
          onDepartmentsChange={setEligibleDepartments}
        />
        <Field id="levels" label="Levels" hint="Optional. Separate levels with commas.">
          <Input id="levels" name="levels" defaultValue={joinList(eligibility.levels)} />
        </Field>
        <Field id="minCgpa" label="Minimum CGPA" hint="Optional.">
          <Input id="minCgpa" name="minCgpa" type="number" step="0.1" defaultValue={eligibility.minCgpa ?? ""} />
        </Field>
        <Field id="graduationYear" label="Graduation year" hint="Optional.">
          <Input id="graduationYear" name="graduationYear" type="number" defaultValue={eligibility.graduationYear ?? ""} />
        </Field>
      </fieldset>
      <fieldset className="grid gap-4 rounded border border-[var(--color-border)] p-4">
        <legend className="px-1 text-sm font-semibold text-[var(--color-heading)]">Questions for applicants</legend>
        {questions.map((question, index) => (
          <div key={index} className="grid gap-3 rounded border border-[var(--color-border)] p-3">
            <Field id={`question-prompt-${index}`} label={`Question ${index + 1}`}>
              <Input
                id={`question-prompt-${index}`}
                value={question.prompt}
                onChange={(event) =>
                  setQuestions((current) =>
                    current.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, prompt: event.target.value } : item,
                    ),
                  )
                }
              />
            </Field>
            <Field id={`question-type-${index}`} label="Answer type">
              <Select
                id={`question-type-${index}`}
                value={question.questionType}
                onChange={(event) =>
                  setQuestions((current) =>
                    current.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, questionType: event.target.value } : item,
                    ),
                  )
                }
              >
                {QUESTION_TYPES.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            {question.questionType === "dropdown" || question.questionType === "multiple_choice" ? (
              <Field id={`question-options-${index}`} label="Choices" hint="Separate choices with commas.">
                <Input
                  id={`question-options-${index}`}
                  value={question.options}
                  onChange={(event) =>
                    setQuestions((current) =>
                      current.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, options: event.target.value } : item,
                      ),
                    )
                  }
                />
              </Field>
            ) : null}
            <label className="flex min-h-11 items-center gap-2 text-sm text-[var(--color-foreground)]">
              <input
                type="checkbox"
                checked={question.required}
                onChange={(event) =>
                  setQuestions((current) =>
                    current.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, required: event.target.checked } : item,
                    ),
                  )
                }
              />
              Required
            </label>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setQuestions((current) => current.filter((_, itemIndex) => itemIndex !== index))}
            >
              Remove question
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="secondary"
          onClick={() =>
            setQuestions((current) => [
              ...current,
              { prompt: "", questionType: "text", options: "", required: true },
            ])
          }
        >
          Add question
        </Button>
      </fieldset>
      <Button type="submit">{initial ? "Save listing" : "Submit listing"}</Button>
    </form>
  )
}
