"use client"

import { useState, type FormEvent } from "react"
import { Alert } from "@/ui/alert"
import { INDUSTRIES, MENTORING_AVAILABILITY } from "@/ui/alumni-fields"
import { Button } from "@/ui/button"
import { Field, Input, Select, Textarea } from "@/ui/field"

export const MentorProfileForm = ({
  initial,
}: {
  initial: {
    offering: boolean
    expertise: string[]
    industry: string | null
    availability: string
    capacity: number
    preferredMode: string
    bio: string | null
  }
}) => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const form = new FormData(event.currentTarget)
    const response = await fetch("/api/mentorship", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        offering: form.get("offering") === "on",
        expertise: String(form.get("expertise") ?? "")
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        industry: String(form.get("industry") ?? ""),
        availability: String(form.get("availability") ?? "not_available"),
        capacity: Number(form.get("capacity") ?? 3),
        preferredMode: String(form.get("preferredMode") ?? "either"),
        bio: String(form.get("bio") ?? ""),
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Mentor profile could not be saved")
      return
    }
    setMessage("Mentor profile saved.")
  }
  return (
    <form className="mb-8 grid max-w-xl gap-3" onSubmit={(event) => void submit(event)}>
      <h2 className="text-xl font-semibold">Offer mentorship</h2>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <label className="flex min-h-11 items-center gap-3">
        <input id="offering" name="offering" type="checkbox" defaultChecked={initial.offering} />
        <span>Offer mentorship</span>
      </label>
      <Field id="expertise" label="Expertise tags">
        <Input id="expertise" name="expertise" defaultValue={initial.expertise.join(", ")} />
      </Field>
      <Field id="industry" label="Industry">
        <Select id="industry" name="industry" defaultValue={initial.industry ?? ""}>
          <option value="">Select industry</option>
          {INDUSTRIES.map((item) => (
            <option key={item.value} value={item.value}>{item.label}</option>
          ))}
        </Select>
      </Field>
      <Field id="availability" label="Availability">
        <Select id="availability" name="availability" defaultValue={initial.availability}>
          {MENTORING_AVAILABILITY.map((item) => (
            <option key={item.value} value={item.value}>{item.label}</option>
          ))}
        </Select>
      </Field>
      <Field id="capacity" label="Capacity">
        <Input id="capacity" name="capacity" type="number" min={1} defaultValue={initial.capacity} />
      </Field>
      <Field id="preferredMode" label="Preferred mode">
        <Select id="preferredMode" name="preferredMode" defaultValue={initial.preferredMode}>
          <option value="either">Either</option>
          <option value="online">Online</option>
          <option value="in_person">In person</option>
        </Select>
      </Field>
      <Field id="bio" label="Short bio">
        <Textarea id="bio" name="bio" defaultValue={initial.bio ?? ""} />
      </Field>
      <Button type="submit">Save mentor profile</Button>
    </form>
  )
}
