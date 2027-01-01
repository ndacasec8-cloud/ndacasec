"use client"

import { useState, type FormEvent } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select, Textarea } from "@/ui/field"

export const OpportunityForm = () => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const form = new FormData(event.currentTarget)
    const created = await fetch("/api/opportunities", {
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
        deadline: new Date(String(form.get("deadline") ?? "")).toISOString(),
      }),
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
    setMessage(`Listing submitted. Status: ${submittedBody.status ?? "pending review"}.`)
  }

  return (
    <form className="mt-6 grid max-w-2xl gap-4" onSubmit={(event) => void submit(event)}>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field id="title" label="Title">
        <Input id="title" name="title" required />
      </Field>
      <Field id="categorySlug" label="Category">
        <Select id="categorySlug" name="categorySlug" defaultValue="employment">
          <option value="employment">Employment</option>
          <option value="internship">Internship</option>
          <option value="graduate-programme">Graduate programme</option>
          <option value="trainee-place">Trainee place</option>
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
      <Field id="applicationInstructions" label="How to apply">
        <Textarea id="applicationInstructions" name="applicationInstructions" required />
      </Field>
      <Field id="deadline" label="Deadline">
        <Input id="deadline" name="deadline" type="datetime-local" required />
      </Field>
      <Button type="submit">Submit listing</Button>
    </form>
  )
}
