"use client"

import { useState, type FormEvent } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select, Textarea } from "@/ui/field"

export const RecruitmentActions = ({
  applicationId,
  status,
}: {
  applicationId: string
  status: string
}) => {
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")

  const updateStatus = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const form = new FormData(event.currentTarget)
    const response = await fetch(`/api/applications/${applicationId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "status",
        status: String(form.get("status") ?? ""),
        internalNote: String(form.get("internalNote") ?? ""),
        decisionReason: String(form.get("decisionReason") ?? "") || undefined,
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Status could not be updated")
      return
    }
    setMessage("Status updated.")
  }

  const schedule = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const form = new FormData(event.currentTarget)
    const response = await fetch("/api/interviews", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        applicationId,
        scheduledAt: String(form.get("scheduledAt") ?? ""),
        mode: String(form.get("mode") ?? "virtual"),
        locationOrLink: String(form.get("locationOrLink") ?? ""),
        instructions: String(form.get("instructions") ?? ""),
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Interview could not be scheduled")
      return
    }
    setMessage("Interview scheduled.")
  }

  return (
    <div className="mt-8 space-y-6">
      {error ? <Alert tone="error">{error}</Alert> : null}
      {message ? <Alert tone="success">{message}</Alert> : null}
      <form className="space-y-3" onSubmit={(event) => void updateStatus(event)}>
        <Field id="status" label="Recruitment status">
          <Select id="status" name="status" defaultValue={status}>
            <option value="under_review">Under review</option>
            <option value="shortlisted">Shortlisted</option>
            <option value="interview_scheduled">Interview scheduled</option>
            <option value="rejected">Rejected</option>
            <option value="selected">Selected</option>
          </Select>
        </Field>
        <Field id="internalNote" label="Internal note" hint="Applicants cannot see this note.">
          <Textarea id="internalNote" name="internalNote" />
        </Field>
        <Field id="decisionReason" label="Internal decision reason">
          <Input id="decisionReason" name="decisionReason" />
        </Field>
        <Button type="submit">Update status</Button>
      </form>
      {status === "shortlisted" || status === "interview_scheduled" ? (
        <form className="space-y-3" onSubmit={(event) => void schedule(event)}>
          <Field id="scheduledAt" label="Interview time">
            <Input id="scheduledAt" name="scheduledAt" type="datetime-local" required />
          </Field>
          <Field id="mode" label="Mode">
            <Select id="mode" name="mode" defaultValue="virtual">
              <option value="virtual">Virtual</option>
              <option value="in_person">In person</option>
              <option value="phone">Phone</option>
            </Select>
          </Field>
          <Field id="locationOrLink" label="Location or meeting link">
            <Input id="locationOrLink" name="locationOrLink" required />
          </Field>
          <Field id="instructions" label="Instructions">
            <Textarea id="instructions" name="instructions" required />
          </Field>
          <Button type="submit">Schedule interview</Button>
        </form>
      ) : null}
    </div>
  )
}
