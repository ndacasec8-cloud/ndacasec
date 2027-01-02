"use client"

import { useState, type FormEvent } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select, Textarea } from "@/ui/field"

const PURPOSES = [
  "CV & cover letter review",
  "Interview prep",
  "Career path",
  "Internship/job search",
  "Other",
]

export const PublishSlotForm = () => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const form = new FormData(event.currentTarget)
    const response = await fetch("/api/counselling/slots", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        startsAt: new Date(String(form.get("startsAt") ?? "")).toISOString(),
        endsAt: new Date(String(form.get("endsAt") ?? "")).toISOString(),
        mode: String(form.get("mode") ?? "in_person"),
        locationOrLink: String(form.get("locationOrLink") ?? ""),
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Slot could not be published")
      return
    }
    setMessage("Slot published.")
  }

  return (
    <form className="mb-8 grid max-w-xl gap-4" onSubmit={(event) => void submit(event)}>
      <h2 className="text-2xl font-semibold">Publish a slot</h2>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field id="startsAt" label="Starts" required>
        <Input id="startsAt" name="startsAt" type="datetime-local" required />
      </Field>
      <Field id="endsAt" label="Ends" required>
        <Input id="endsAt" name="endsAt" type="datetime-local" required />
      </Field>
      <Field id="mode" label="Mode" required>
        <Select id="mode" name="mode" required defaultValue="in_person">
          <option value="in_person">In person</option>
          <option value="online">Online</option>
        </Select>
      </Field>
      <Field
        id="locationOrLink"
        label="Location or meeting link"
        required
        hint="For in-person slots, enter the room or campus location. For online slots, enter the meeting link."
      >
        <Input id="locationOrLink" name="locationOrLink" required />
      </Field>
      <Button type="submit">Publish slot</Button>
    </form>
  )
}

export const BookSlotForm = ({ slotId }: { slotId: string }) => {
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
        slotId,
        purpose: String(form.get("purpose") ?? ""),
        details: String(form.get("details") ?? ""),
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Booking could not be saved")
      return
    }
    setMessage("Booking requested.")
  }

  return (
    <form className="space-y-2" onSubmit={(event) => void submit(event)}>
      <Field id={`purpose-${slotId}`} label="Purpose">
        <Select id={`purpose-${slotId}`} name="purpose" required>
          {PURPOSES.map((purpose) => (
            <option key={purpose} value={purpose}>
              {purpose}
            </option>
          ))}
        </Select>
      </Field>
      <Field id={`details-${slotId}`} label="Notes">
        <Textarea id={`details-${slotId}`} name="details" />
      </Field>
      <Button type="submit">Book slot</Button>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
    </form>
  )
}

export const BookingActions = ({
  bookingId,
  status,
  openSlots,
}: {
  bookingId: string
  status: string
  openSlots: { id: string; label: string }[]
}) => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [meetingLink, setMeetingLink] = useState("")
  const [staffNote, setStaffNote] = useState("")
  const [newSlotId, setNewSlotId] = useState(openSlots[0]?.id ?? "")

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
    <div className="grid min-w-56 gap-2">
      {status === "pending" || status === "rescheduled" ? (
        <Field id={`link-${bookingId}`} label="Meeting link">
          <Input
            id={`link-${bookingId}`}
            value={meetingLink}
            onChange={(event) => setMeetingLink(event.target.value)}
            placeholder="https://"
          />
        </Field>
      ) : null}
      <Field id={`note-${bookingId}`} label="Staff note">
        <Textarea id={`note-${bookingId}`} value={staffNote} onChange={(event) => setStaffNote(event.target.value)} />
      </Field>
      <div className="flex flex-wrap gap-2">
        {status === "pending" || status === "rescheduled" ? (
          <Button
            type="button"
            onClick={() => void send({ action: "approve", meetingLink, staffNote })}
          >
            Approve booking
          </Button>
        ) : null}
        {status === "pending" ? (
          <Button type="button" variant="secondary" onClick={() => void send({ action: "reject", staffNote })}>
            Reject booking
          </Button>
        ) : null}
        {status === "approved" || status === "rescheduled" ? (
          <Button type="button" variant="secondary" onClick={() => void send({ action: "complete", staffNote })}>
            Mark completed
          </Button>
        ) : null}
      </div>
      {openSlots.length > 0 ? (
        <Field id={`slot-${bookingId}`} label="Move to another open slot">
          <select
            id={`slot-${bookingId}`}
            className="min-h-11 w-full rounded border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 text-sm"
            value={newSlotId}
            onChange={(event) => setNewSlotId(event.target.value)}
          >
            {openSlots.map((slot) => (
              <option key={slot.id} value={slot.id}>
                {slot.label}
              </option>
            ))}
          </select>
        </Field>
      ) : null}
      {openSlots.length > 0 ? (
        <Button type="button" variant="secondary" onClick={() => void send({ action: "reschedule", newSlotId })}>
          Reschedule booking
        </Button>
      ) : null}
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
  openSlots,
}: {
  bookingId: string
  status: string
  startsAt: string
  noticeHours: number
  canChange: boolean
  openSlots: { id: string; label: string }[]
}) => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [newSlotId, setNewSlotId] = useState(openSlots[0]?.id ?? "")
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
    <div className="mt-2 flex flex-wrap gap-2">
      <Button type="button" variant="secondary" onClick={() => void send({ action: "cancel" })}>
        Cancel
      </Button>
      {openSlots.length > 0 ? (
        <>
          <select
            className="min-h-11 rounded border border-[var(--color-border)] px-3 text-sm"
            value={newSlotId}
            onChange={(event) => setNewSlotId(event.target.value)}
            aria-label="New slot"
          >
            {openSlots.map((slot) => (
              <option key={slot.id} value={slot.id}>
                {slot.label}
              </option>
            ))}
          </select>
          <Button type="button" variant="secondary" onClick={() => void send({ action: "reschedule", newSlotId })}>
            Reschedule
          </Button>
        </>
      ) : null}
      {message ? <p role="status">{message}</p> : null}
      {error ? <p role="alert">{error}</p> : null}
    </div>
  )
}

export const CaseNoteForm = ({
  subjects,
}: {
  subjects: { id: string; fullName: string; email: string; role: string; faculty?: string | null; department?: string | null; programme?: string | null; level?: string | null; graduationYear?: number | null; academicStatus?: string | null }[]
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
              {subject.faculty || subject.department ? ` · ${[subject.faculty, subject.department, subject.programme, subject.level, subject.graduationYear, subject.academicStatus].filter(Boolean).join(" · ")}` : ""}
            </option>
          ))}
        </select>
      </Field>
      {notes.length > 0 ? (
        <ul className="space-y-2">
          {notes.map((note) => (
            <li key={note.id} className="rounded border border-[var(--color-border)] bg-[var(--color-card)] p-3 text-sm text-[var(--color-foreground)]">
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
