"use client"

import { useState, type FormEvent } from "react"
import { Alert } from "@/ui/alert"
import { DIRECTORY_VISIBILITY_FIELDS, INDUSTRIES, JOB_TYPES, MENTORING_AVAILABILITY } from "@/ui/alumni-fields"
import { Button } from "@/ui/button"
import { Field, Input, Select, Textarea } from "@/ui/field"

type CareerProfile = {
  currentEmployer: string | null
  jobTitle: string | null
  jobType: string | null
  industry: string | null
  location: string | null
  linkedinUrl: string | null
  biography: string | null
  highlights: string | null
  mentoringAvailability: string | null
  fieldVisibility: Record<string, boolean>
}

export const AlumniCareerForm = ({ initial }: { initial: CareerProfile }) => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const form = new FormData(event.currentTarget)
    const fieldVisibility: Record<string, boolean> = {}
    for (const field of DIRECTORY_VISIBILITY_FIELDS) {
      fieldVisibility[field.key] = form.get(`visible-${field.key}`) === "on"
    }
    const response = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        currentEmployer: String(form.get("currentEmployer") ?? ""),
        jobTitle: String(form.get("jobTitle") ?? ""),
        jobType: String(form.get("jobType") ?? ""),
        industry: String(form.get("industry") ?? ""),
        location: String(form.get("location") ?? ""),
        linkedinUrl: String(form.get("linkedinUrl") ?? ""),
        biography: String(form.get("biography") ?? ""),
        highlights: String(form.get("highlights") ?? ""),
        mentoringAvailability: String(form.get("mentoringAvailability") ?? "not_available"),
        fieldVisibility,
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Career details could not be saved")
      return
    }
    setMessage("Career details saved.")
  }

  const shown = (key: string) => initial.fieldVisibility[key] !== false

  return (
    <form className="mb-8 grid max-w-2xl gap-3" onSubmit={(event) => void submit(event)}>
      <h2 className="text-2xl font-semibold">Career and directory details</h2>
      <p className="type-help">
        Choose which details signed-in students and alumni can see. Email and LinkedIn stay hidden until a connection is accepted and you allow contact.
      </p>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field id="currentEmployer" label="Current employer">
        <Input id="currentEmployer" name="currentEmployer" defaultValue={initial.currentEmployer ?? ""} />
      </Field>
      <Field id="jobTitle" label="Job title">
        <Input id="jobTitle" name="jobTitle" defaultValue={initial.jobTitle ?? ""} />
      </Field>
      <Field id="jobType" label="Job type">
        <Select id="jobType" name="jobType" defaultValue={initial.jobType ?? ""}>
          <option value="">Select job type</option>
          {JOB_TYPES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="industry" label="Industry">
        <Select id="industry" name="industry" defaultValue={initial.industry ?? ""}>
          <option value="">Select industry</option>
          {INDUSTRIES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="location" label="Location (city, country)">
        <Input id="location" name="location" defaultValue={initial.location ?? ""} />
      </Field>
      <Field id="mentoringAvailability" label="Mentoring availability">
        <Select id="mentoringAvailability" name="mentoringAvailability" defaultValue={initial.mentoringAvailability ?? "not_available"}>
          {MENTORING_AVAILABILITY.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="linkedinUrl" label="LinkedIn URL">
        <Input id="linkedinUrl" name="linkedinUrl" defaultValue={initial.linkedinUrl ?? ""} />
      </Field>
      <Field id="biography" label="Short bio">
        <Textarea id="biography" name="biography" defaultValue={initial.biography ?? ""} />
      </Field>
      <Field id="highlights" label="Highlights and achievements">
        <Textarea id="highlights" name="highlights" defaultValue={initial.highlights ?? ""} />
      </Field>
      <fieldset className="grid gap-2">
        <legend className="type-label">Visible in the directory</legend>
        {DIRECTORY_VISIBILITY_FIELDS.map((field) => (
          <label key={field.key} className="flex min-h-11 items-center gap-3">
            <input
              id={`visible-${field.key}`}
              name={`visible-${field.key}`}
              type="checkbox"
              defaultChecked={shown(field.key)}
            />
            <span>{field.label}</span>
          </label>
        ))}
      </fieldset>
      <p className="type-help">Upload or replace your photo in the documents section below.</p>
      <Button type="submit">Save career details</Button>
    </form>
  )
}
