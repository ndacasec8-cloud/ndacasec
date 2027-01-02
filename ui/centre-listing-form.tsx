"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select, Textarea } from "@/ui/field"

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

const splitList = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)

export const CentreListingForm = ({ categories }: { categories: { slug: string; name: string }[] }) => {
  const router = useRouter()
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [questions, setQuestions] = useState<QuestionDraft[]>([])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setBusy(true)
    const form = new FormData(event.currentTarget)
    const deadline = String(form.get("deadline") ?? "")
    const departments = splitList(String(form.get("departments") ?? ""))
    const levels = splitList(String(form.get("levels") ?? ""))
    const minCgpa = String(form.get("minCgpa") ?? "").trim()
    const graduationYear = String(form.get("graduationYear") ?? "").trim()
    const response = await fetch("/api/admin/opportunities", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        categorySlug: String(form.get("categorySlug") ?? ""),
        title: String(form.get("title") ?? ""),
        description: String(form.get("description") ?? ""),
        requirements: String(form.get("requirements") ?? ""),
        qualifications: String(form.get("qualifications") ?? ""),
        location: String(form.get("location") ?? ""),
        applicationInstructions: String(form.get("applicationInstructions") ?? ""),
        salaryText: String(form.get("salaryText") ?? "") || undefined,
        deadline: deadline ? new Date(deadline).toISOString() : "",
        eligibility: {
          ...(departments.length ? { departments } : {}),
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
      }),
    })
    const body = (await response.json()) as { id?: string; error?: string }
    setBusy(false)
    if (!response.ok || !body.id) {
      setError(body.error ?? "The opportunity could not be published")
      return
    }
    router.push(`/admin/opportunities/${body.id}`)
    router.refresh()
  }

  return (
    <form className="grid max-w-2xl gap-4" onSubmit={(event) => void submit(event)}>
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field id="title" label="Title">
        <Input id="title" name="title" required />
      </Field>
      <Field id="categorySlug" label="Type">
        <Select id="categorySlug" name="categorySlug" defaultValue={categories[0]?.slug ?? ""} required>
          {categories.map((category) => (
            <option key={category.slug} value={category.slug}>{category.name}</option>
          ))}
        </Select>
      </Field>
      <Field id="description" label="Description">
        <Textarea id="description" name="description" required />
      </Field>
      <Field id="requirements" label="Requirements">
        <Textarea id="requirements" name="requirements" required />
      </Field>
      <Field id="qualifications" label="Qualifications">
        <Textarea id="qualifications" name="qualifications" required />
      </Field>
      <Field id="location" label="Location">
        <Input id="location" name="location" required />
      </Field>
      <Field id="salaryText" label="Pay" hint="Optional. Leave blank if you do not want to show pay.">
        <Input id="salaryText" name="salaryText" />
      </Field>
      <Field id="applicationInstructions" label="How to apply">
        <Textarea id="applicationInstructions" name="applicationInstructions" required />
      </Field>
      <Field id="deadline" label="Application deadline">
        <Input id="deadline" name="deadline" type="datetime-local" required />
      </Field>
      <fieldset className="grid gap-4 rounded border border-[var(--color-border)] p-4">
        <legend className="px-1 text-sm font-semibold text-[var(--color-heading)]">Who can apply</legend>
        <Field id="departments" label="Departments" hint="Optional. Separate names with commas.">
          <Input id="departments" name="departments" />
        </Field>
        <Field id="levels" label="Levels" hint="Optional. Separate levels with commas.">
          <Input id="levels" name="levels" />
        </Field>
        <Field id="minCgpa" label="Minimum CGPA" hint="Optional.">
          <Input id="minCgpa" name="minCgpa" type="number" step="0.1" />
        </Field>
        <Field id="graduationYear" label="Graduation year" hint="Optional.">
          <Input id="graduationYear" name="graduationYear" type="number" />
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
                  <option key={value} value={value}>{label}</option>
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
            setQuestions((current) => [...current, { prompt: "", questionType: "text", options: "", required: true }])
          }
        >
          Add a question
        </Button>
      </fieldset>
      <Button type="submit" disabled={busy}>{busy ? "Publishing…" : "Publish opportunity"}</Button>
    </form>
  )
}
