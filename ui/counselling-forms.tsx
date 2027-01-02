"use client"

import { useState, type FormEvent } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select, Textarea } from "@/ui/field"

export const COUNSELLING_PURPOSES = [
  "CV & Cover Letter Review",
  "Interview Preparation",
  "Career Path Guidance",
  "Internship/Job Search Support",
  "Other",
] as const

const SERVICES = [
  "CV & Cover Letter Review",
  "Interview Preparation",
  "Career Path Guidance",
  "Internship Support",
] as const

export const BookingRequestForm = ({
  mode,
  fullName = "",
  email = "",
  students = [],
  counsellors = [],
}: {
  mode: "self" | "staff"
  fullName?: string
  email?: string
  students?: { id: string; fullName: string; email: string; role: string }[]
  counsellors?: { id: string; fullName: string; email: string }[]
}) => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const form = new FormData(event.currentTarget)
    const response = await fetch("/api/counselling/bookings", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        purpose: String(form.get("purpose") ?? ""),
        details: String(form.get("details") ?? ""),
        preferredDate: String(form.get("preferredDate") ?? ""),
        preferredTime: String(form.get("preferredTime") ?? ""),
        fullName: String(form.get("fullName") ?? ""),
        email: String(form.get("email") ?? ""),
        requesterAccountId: String(form.get("requesterAccountId") ?? "") || undefined,
        providerAccountId: String(form.get("providerAccountId") ?? "") || undefined,
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Booking request could not be saved")
      return
    }
    setMessage("Booking request submitted.")
    event.currentTarget.reset()
  }

  return (
    <div className="mb-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
      <form className="grid max-w-xl gap-4" onSubmit={(event) => void submit(event)}>
        <h2 className="text-2xl font-semibold">Book a Counselling Session</h2>
        {message ? <Alert tone="success">{message}</Alert> : null}
        {error ? <Alert tone="error">{error}</Alert> : null}
        {mode === "staff" ? (
          <Field id="requesterAccountId" label="Student or graduate" required>
            <Select id="requesterAccountId" name="requesterAccountId" required defaultValue="">
              <option value="">Choose a person</option>
              {students.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.fullName} · {person.email}
                </option>
              ))}
            </Select>
          </Field>
        ) : (
          <>
            <Field id="fullName" label="Full Name" required>
              <Input id="fullName" name="fullName" required defaultValue={fullName} />
            </Field>
            <Field id="email" label="Email Address" required>
              <Input id="email" name="email" type="email" required defaultValue={email} />
            </Field>
          </>
        )}
        <Field id="preferredDate" label="Preferred Date" required>
          <Input id="preferredDate" name="preferredDate" type="date" required />
        </Field>
        <Field id="preferredTime" label="Preferred Time" required>
          <Input id="preferredTime" name="preferredTime" type="time" required />
        </Field>
        <Field id="purpose" label="Purpose of Session" required>
          <Select id="purpose" name="purpose" required defaultValue="">
            <option value="">Select a purpose</option>
            {COUNSELLING_PURPOSES.map((purpose) => (
              <option key={purpose} value={purpose}>
                {purpose}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="details" label="Additional Notes">
          <Textarea id="details" name="details" />
        </Field>
        {mode === "staff" && counsellors.length > 0 ? (
          <Field id="providerAccountId" label="Assign counsellor">
            <Select id="providerAccountId" name="providerAccountId" defaultValue="">
              <option value="">Unassigned queue</option>
              {counsellors.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.fullName} · {person.email}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
        <Button type="submit">Submit Booking Request</Button>
      </form>
      <aside className="rounded-[var(--radius)] border border-[var(--color-border)] p-4">
        <h3 className="font-semibold">Services</h3>
        <ul className="mt-3 space-y-2 text-sm text-[var(--color-muted-foreground)]">
          {SERVICES.map((service) => (
            <li key={service}>{service}</li>
          ))}
        </ul>
      </aside>
    </div>
  )
}

export const BookingActions = ({
  bookingId,
  status,
  preferredDate,
  preferredTime,
  assigned,
}: {
  bookingId: string
  status: string
  preferredDate?: string | null
  preferredTime?: string | null
  assigned: boolean
}) => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [meetingLink, setMeetingLink] = useState("")
  const [staffNote, setStaffNote] = useState("")
  const [confirmedStartsAt, setConfirmedStartsAt] = useState(
    preferredDate && preferredTime ? `${preferredDate}T${preferredTime}` : "",
  )
  const [confirmedEndsAt, setConfirmedEndsAt] = useState("")
  const [proposeDate, setProposeDate] = useState(preferredDate ?? "")
  const [proposeTime, setProposeTime] = useState(preferredTime ?? "")

  const send = async (payload: Record<string, string>) => {
    setError("")
    setMessage("")
    const response = await fetch(`/api/counselling/bookings/${bookingId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Booking could not be updated")
      return
    }
    setMessage("Booking updated.")
  }

  const active = status === "pending" || status === "approved" || status === "rescheduled"
  if (!active) return <span>—</span>

  return (
    <div className="grid min-w-64 gap-2">
      {!assigned && status === "pending" ? (
        <Button type="button" variant="secondary" onClick={() => void send({ action: "claim" })}>
          Claim request
        </Button>
      ) : null}
      {status === "pending" || status === "rescheduled" ? (
        <>
          <Field id={`starts-${bookingId}`} label="Confirm date and time">
            <Input
              id={`starts-${bookingId}`}
              type="datetime-local"
              value={confirmedStartsAt}
              onChange={(event) => setConfirmedStartsAt(event.target.value)}
              required
            />
          </Field>
          <Field id={`ends-${bookingId}`} label="End time (optional)">
            <Input
              id={`ends-${bookingId}`}
              type="datetime-local"
              value={confirmedEndsAt}
              onChange={(event) => setConfirmedEndsAt(event.target.value)}
            />
          </Field>
          <Field id={`link-${bookingId}`} label="Meeting link">
            <Input
              id={`link-${bookingId}`}
              value={meetingLink}
              onChange={(event) => setMeetingLink(event.target.value)}
              placeholder="https://"
            />
          </Field>
        </>
      ) : null}
      <Field id={`note-${bookingId}`} label="Staff note">
        <Textarea id={`note-${bookingId}`} value={staffNote} onChange={(event) => setStaffNote(event.target.value)} />
      </Field>
      <div className="flex flex-wrap gap-2">
        {status === "pending" || status === "rescheduled" ? (
          <Button
            type="button"
            onClick={() =>
              void send({
                action: "approve",
                meetingLink,
                staffNote,
                confirmedStartsAt: confirmedStartsAt ? new Date(confirmedStartsAt).toISOString() : "",
                confirmedEndsAt: confirmedEndsAt ? new Date(confirmedEndsAt).toISOString() : "",
              })
            }
          >
            Confirm session
          </Button>
        ) : null}
        {status === "pending" ? (
          <Button type="button" variant="secondary" onClick={() => void send({ action: "reject", staffNote })}>
            Reject
          </Button>
        ) : null}
        {status === "approved" || status === "rescheduled" ? (
          <Button type="button" variant="secondary" onClick={() => void send({ action: "complete", staffNote })}>
            Mark completed
          </Button>
        ) : null}
      </div>
      {(status === "pending" || status === "approved" || status === "rescheduled") && (
        <div className="grid gap-2 border-t border-[var(--color-border)] pt-2">
          <Field id={`propose-date-${bookingId}`} label="Propose another date">
            <Input
              id={`propose-date-${bookingId}`}
              type="date"
              value={proposeDate}
              onChange={(event) => setProposeDate(event.target.value)}
            />
          </Field>
          <Field id={`propose-time-${bookingId}`} label="Propose another time">
            <Input
              id={`propose-time-${bookingId}`}
              type="time"
              value={proposeTime}
              onChange={(event) => setProposeTime(event.target.value)}
            />
          </Field>
          <Button
            type="button"
            variant="secondary"
            onClick={() =>
              void send({
                action: "reschedule",
                preferredDate: proposeDate,
                preferredTime: proposeTime,
                staffNote,
              })
            }
          >
            Propose new time
          </Button>
        </div>
      )}
      {message ? <p role="status">{message}</p> : null}
      {error ? <p role="alert">{error}</p> : null}
    </div>
  )
}

export const StudentBookingActions = ({
  bookingId,
  status,
  noticeHours,
  canChange,
  preferredDate,
  preferredTime,
}: {
  bookingId: string
  status: string
  startsAt: string | null
  noticeHours: number
  canChange: boolean
  preferredDate?: string | null
  preferredTime?: string | null
}) => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [date, setDate] = useState(preferredDate ?? "")
  const [time, setTime] = useState(preferredTime ?? "")
  const active = status === "pending" || status === "approved" || status === "rescheduled"
  if (!active) return null
  if (!canChange) {
    return <p className="type-help">Cancel and reschedule close {noticeHours} hours before the session.</p>
  }

  const send = async (payload: Record<string, string>) => {
    setError("")
    setMessage("")
    const response = await fetch(`/api/counselling/bookings/${bookingId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Booking could not be updated")
      return
    }
    setMessage("Booking updated.")
  }

  return (
    <div className="mt-3 grid gap-2">
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" onClick={() => void send({ action: "cancel" })}>
          Cancel
        </Button>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <Field id={`reschedule-date-${bookingId}`} label="New preferred date">
          <Input
            id={`reschedule-date-${bookingId}`}
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </Field>
        <Field id={`reschedule-time-${bookingId}`} label="New preferred time">
          <Input
            id={`reschedule-time-${bookingId}`}
            type="time"
            value={time}
            onChange={(event) => setTime(event.target.value)}
          />
        </Field>
        <Button
          type="button"
          variant="secondary"
          onClick={() => void send({ action: "reschedule", preferredDate: date, preferredTime: time })}
        >
          Reschedule
        </Button>
      </div>
      {message ? <p role="status">{message}</p> : null}
      {error ? <p role="alert">{error}</p> : null}
    </div>
  )
}

export const CaseNoteForm = ({
  subjects,
}: {
  subjects: {
    id: string
    fullName: string
    email: string
    role: string
    faculty?: string | null
    department?: string | null
    programme?: string | null
    level?: string | null
    graduationYear?: number | null
    academicStatus?: string | null
  }[]
}) => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [subjectAccountId, setSubjectAccountId] = useState("")
  const [notes, setNotes] = useState<{ id: string; body: string; createdAt: string }[]>([])

  const loadNotes = async (accountId: string) => {
    setSubjectAccountId(accountId)
    setNotes([])
    if (!accountId) return
    const response = await fetch(`/api/case-notes?subjectAccountId=${encodeURIComponent(accountId)}`)
    const body = (await response.json()) as { rows?: { id: string; body: string; createdAt: string }[]; error?: string }
    if (!response.ok) {
      setError(body.error ?? "Case notes could not be loaded")
      return
    }
    setNotes(body.rows ?? [])
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const form = new FormData(event.currentTarget)
    const response = await fetch("/api/case-notes", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        subjectAccountId,
        body: String(form.get("body") ?? ""),
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Case note could not be saved")
      return
    }
    setMessage("Private case note saved.")
    await loadNotes(subjectAccountId)
  }

  return (
    <div className="mt-8 grid max-w-xl gap-4">
      <h2 className="text-2xl font-semibold">Private case notes</h2>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field id="subjectAccountId" label="Student or graduate">
        <select
          id="subjectAccountId"
          className="min-h-11 w-full rounded border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 text-sm"
          value={subjectAccountId}
          onChange={(event) => void loadNotes(event.target.value)}
        >
          <option value="">Choose a person</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.fullName} · {subject.email}
              {subject.faculty || subject.department
                ? ` · ${[subject.faculty, subject.department, subject.programme, subject.level, subject.graduationYear, subject.academicStatus].filter(Boolean).join(" · ")}`
                : ""}
            </option>
          ))}
        </select>
      </Field>
      {notes.length > 0 ? (
        <ul className="space-y-2">
          {notes.map((note) => (
            <li
              key={note.id}
              className="rounded border border-[var(--color-border)] bg-[var(--color-card)] p-3 text-sm text-[var(--color-foreground)]"
            >
              <p>{note.body}</p>
              <p className="mt-1 type-help">{note.createdAt.slice(0, 16).replace("T", " ")}</p>
            </li>
          ))}
        </ul>
      ) : subjectAccountId ? (
        <p className="type-help">No case notes for this person yet.</p>
      ) : null}
      <form className="grid gap-4" onSubmit={(event) => void submit(event)}>
        <Field id="body" label="Note">
          <Textarea id="body" name="body" required />
        </Field>
        <Button type="submit" disabled={!subjectAccountId}>
          Save case note
        </Button>
      </form>
    </div>
  )
}
