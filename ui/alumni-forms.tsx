"use client"

import { useState, type FormEvent } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select, Textarea } from "@/ui/field"

export type DirectoryPreference = {
  optedIn: boolean
  mentoringAvailable: boolean
  allowContact: boolean
  visibleFields: string[]
  sector: string
}

export const DirectoryPreferenceForm = ({ initial }: { initial: DirectoryPreference }) => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const form = new FormData(event.currentTarget)
    const visibleFields = ["fullName", "graduationYear", "department", "sector"].filter(
      (field) => field === "fullName" || form.get(`field-${field}`) === "on",
    )
    const response = await fetch("/api/directory", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        optedIn: form.get("optedIn") === "on",
        mentoringAvailable: form.get("mentoringAvailable") === "on",
        allowContact: form.get("allowContact") === "on",
        visibleFields,
        sector: String(form.get("sector") ?? ""),
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Directory preference could not be saved")
      return
    }
    setMessage("Directory preference saved.")
  }

  return (
    <form className="mb-8 grid max-w-xl gap-3" onSubmit={(event) => void submit(event)}>
      <h2 className="text-2xl font-semibold">Directory and mentoring</h2>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <label className="flex min-h-11 items-center gap-3">
        <input id="optedIn" name="optedIn" type="checkbox" defaultChecked={initial.optedIn} />
        <span>Show me in the alumni directory</span>
      </label>
      <label className="flex min-h-11 items-center gap-3">
        <input
          id="mentoringAvailable"
          name="mentoringAvailable"
          type="checkbox"
          defaultChecked={initial.mentoringAvailable}
        />
        <span>Available for mentoring</span>
      </label>
      <label className="flex min-h-11 items-center gap-3">
        <input id="allowContact" name="allowContact" type="checkbox" defaultChecked={initial.allowContact} />
        <span>Allow email and LinkedIn to be shown to accepted connections</span>
      </label>
      <label className="flex min-h-11 items-center gap-3">
        <input
          id="field-department"
          name="field-department"
          type="checkbox"
          defaultChecked={initial.visibleFields.includes("department")}
        />
        <span>Show department</span>
      </label>
      <label className="flex min-h-11 items-center gap-3">
        <input
          id="field-graduationYear"
          name="field-graduationYear"
          type="checkbox"
          defaultChecked={initial.visibleFields.includes("graduationYear")}
        />
        <span>Show graduation year</span>
      </label>
      <label className="flex min-h-11 items-center gap-3">
        <input
          id="field-sector"
          name="field-sector"
          type="checkbox"
          defaultChecked={initial.visibleFields.includes("sector")}
        />
        <span>Show sector</span>
      </label>
      <Field id="sector" label="Sector">
        <Input id="sector" name="sector" defaultValue={initial.sector} />
      </Field>
      <Button type="submit">Save directory preference</Button>
    </form>
  )
}

export const MentoringRequestForm = ({ mentorAccountId }: { mentorAccountId: string }) => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const form = new FormData(event.currentTarget)
    const response = await fetch("/api/mentoring", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        mentorAccountId,
        message: String(form.get("message") ?? ""),
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Mentoring request could not be sent")
      return
    }
    setMessage("Mentoring request sent.")
  }

  return (
    <form className="space-y-2" onSubmit={(event) => void submit(event)}>
      <Field id={`mentor-message-${mentorAccountId}`} label="Mentoring message">
        <Textarea id={`mentor-message-${mentorAccountId}`} name="message" required />
      </Field>
      <Button type="submit">Request mentoring</Button>
      {message ? <p role="status">{message}</p> : null}
      {error ? <p role="alert">{error}</p> : null}
    </form>
  )
}

export const MentoringReportForm = ({
  directoryAccountId,
  mentoringRequestId,
}: {
  directoryAccountId?: string
  mentoringRequestId?: string
}) => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const fieldId = `report-${directoryAccountId ?? mentoringRequestId ?? "mentoring"}`

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const response = await fetch("/api/mentoring", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        reportReason: String(form.get("reportReason") ?? ""),
        directoryAccountId,
        mentoringRequestId,
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "The report could not be sent")
      return
    }
    formElement.reset()
    setMessage("The report was sent to the centre.")
  }

  return (
    <form className="mt-2 space-y-2" onSubmit={(event) => void submit(event)}>
      <Field id={fieldId} label="Report a concern">
        <Textarea id={fieldId} name="reportReason" required />
      </Field>
      <Button type="submit" variant="secondary">
        Send report
      </Button>
      {message ? <p role="status">{message}</p> : null}
      {error ? <p role="alert">{error}</p> : null}
    </form>
  )
}

export const MentoringDecisionForm = ({ requestId }: { requestId: string }) => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const decide = async (decision: "accepted" | "declined") => {
    setError("")
    setMessage("")
    const response = await fetch("/api/mentoring", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ requestId, decision }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Decision could not be saved")
      return
    }
    setMessage(decision === "accepted" ? "Mentoring request accepted." : "Mentoring request declined.")
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" onClick={() => void decide("accepted")}>
        Accept mentoring
      </Button>
      <Button type="button" variant="secondary" onClick={() => void decide("declined")}>
        Decline mentoring
      </Button>
      {message ? <p role="status">{message}</p> : null}
      {error ? <p role="alert">{error}</p> : null}
    </div>
  )
}

export const OutcomeForm = ({ wave }: { wave: "6m" | "12m" }) => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const form = new FormData(event.currentTarget)
    const response = await fetch("/api/outcomes", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        wave,
        destination: String(form.get("destination") ?? ""),
        organisationName: String(form.get("organisationName") ?? ""),
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Outcome could not be saved")
      return
    }
    setMessage("Outcome saved.")
  }

  return (
    <form className="mb-6 grid max-w-xl gap-3" onSubmit={(event) => void submit(event)}>
      <h2 className="text-2xl font-semibold">{wave === "6m" ? "Six-month outcome" : "Twelve-month outcome"}</h2>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field id={`destination-${wave}`} label="Destination">
        <Select id={`destination-${wave}`} name="destination" defaultValue="employed">
          <option value="employed">Employed</option>
          <option value="nysc">NYSC</option>
          <option value="further_study">Further study</option>
          <option value="unemployed">Unemployed</option>
          <option value="other">Other</option>
        </Select>
      </Field>
      <Field id={`organisation-${wave}`} label="Organisation">
        <Input id={`organisation-${wave}`} name="organisationName" />
      </Field>
      <Button type="submit">Submit outcome</Button>
    </form>
  )
}
