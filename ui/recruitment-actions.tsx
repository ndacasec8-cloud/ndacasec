"use client"

import { useState, type FormEvent } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select, Textarea } from "@/ui/field"

const localDateTime = (value: string) => {
  const date = new Date(value)
  const pad = (part: number) => String(part).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export const RecruitmentActions = ({
  applicationId,
  status,
  interviews = [],
}: {
  applicationId: string
  status: string
  interviews?: {
    id: string
    status: string
    scheduledAt: string
    locationOrLink: string | null
    instructions: string | null
  }[]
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

  const changeInterview = async (interviewId: string, action: "reschedule" | "cancel", form?: HTMLFormElement) => {
    setError("")
    setMessage("")
    const data = form ? new FormData(form) : null
    const response = await fetch(`/api/interviews/${interviewId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(
        action === "cancel"
          ? { action }
          : {
              action,
              scheduledAt: String(data?.get("scheduledAt") ?? ""),
              locationOrLink: String(data?.get("locationOrLink") ?? ""),
              instructions: String(data?.get("instructions") ?? ""),
            },
      ),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Interview could not be updated")
      return
    }
    setMessage(action === "cancel" ? "Interview cancelled." : "Interview rescheduled.")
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
      {interviews
        .filter((interview) => interview.status !== "cancelled")
        .map((interview) => (
          <form
            key={interview.id}
            className="space-y-3 rounded border border-[var(--color-border)] p-4"
            onSubmit={(event) => {
              event.preventDefault()
              void changeInterview(interview.id, "reschedule", event.currentTarget)
            }}
          >
            <p className="text-sm font-semibold text-[var(--color-heading)]">Change this interview</p>
            <Field id={`scheduledAt-${interview.id}`} label="Interview time">
              <Input
                id={`scheduledAt-${interview.id}`}
                name="scheduledAt"
                type="datetime-local"
                defaultValue={localDateTime(interview.scheduledAt)}
                required
              />
            </Field>
            <Field id={`location-${interview.id}`} label="Location or meeting link">
              <Input id={`location-${interview.id}`} name="locationOrLink" defaultValue={interview.locationOrLink ?? ""} />
            </Field>
            <Field id={`instructions-${interview.id}`} label="Instructions">
              <Textarea id={`instructions-${interview.id}`} name="instructions" defaultValue={interview.instructions ?? ""} />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button type="submit">Reschedule interview</Button>
              <Button type="button" variant="secondary" onClick={() => void changeInterview(interview.id, "cancel")}>
                Cancel interview
              </Button>
            </div>
          </form>
        ))}
    </div>
  )
}
