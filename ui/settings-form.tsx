"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select } from "@/ui/field"
import { applyOptimisticSetting } from "@/ui/settings-toggle"

type SettingsFormProps = {
  settings: Record<string, unknown>
}

const BOOLEAN_SETTINGS = [
  ["studentVerificationRequired", "Student verification required"],
  ["publicEmployerSelfRegistration", "Public employer self-registration"],
  ["profileRequiredBeforeApply", "Profile required before apply"],
  ["applicationWithdrawalAllowed", "Application withdrawal allowed"],
  ["deadlineExceptionEnabled", "Deadline exception enabled"],
  ["alumniDirectoryOptIn", "Alumni directory opt-in"],
  ["mentoringEnabled", "Mentoring enabled"],
  ["siwesModule", "Industrial training module"],
  ["traineeSeasonsModule", "Trainee seasons module"],
  ["cvClinicModule", "CV clinic module"],
  ["outcomesModule", "Outcomes module"],
  ["readinessScores", "Readiness scores"],
  ["counsellingModule", "Counselling module"],
  ["eventsModule", "Events module"],
  ["resourcesModule", "Resources module"],
  ["alumniModule", "Alumni module"],
  ["alumniCounsellingEnabled", "Alumni counselling"],
  ["employerTeamsEnabled", "Employer organisation teams"],
  ["guestCounsellingEnabled", "Guest counselling booking"],
  ["applicationDraftsEnabled", "Application drafts"],
  ["bookingAutoConfirm", "Booking auto-confirm"],
] as const

export const SettingsForm = ({ settings }: SettingsFormProps) => {
  const [values, setValues] = useState(settings)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const save = async (key: string, value: unknown) => {
    setMessage("")
    setError("")
    const previous = values[key]
    setValues((current) => applyOptimisticSetting(current, key, value))
    const response = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ key, value }),
    })
    const body = (await response.json()) as { error?: string; value?: unknown }
    if (!response.ok) {
      setValues((current) => applyOptimisticSetting(current, key, previous))
      setError(body.error ?? "Setting could not be saved.")
      return
    }
    setValues((current) => ({ ...current, [key]: body.value }))
    setMessage(`Saved ${key}.`)
  }

  return (
    <div className="space-y-6">
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field id="opportunityApprovalMode" label="Opportunity approval mode">
        <Select
          id="opportunityApprovalMode"
          value={String(values.opportunityApprovalMode ?? "school_review")}
          onChange={(event) => save("opportunityApprovalMode", event.target.value)}
        >
          <option value="school_review">School review</option>
          <option value="auto_approve">Auto approve</option>
        </Select>
      </Field>
      {BOOLEAN_SETTINGS.map(([key, label]) => (
        <label key={key} className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            checked={Boolean(values[key])}
            onChange={(event) => save(key, event.target.checked)}
          />
          <span>{label}</span>
        </label>
      ))}
      <Field id="sessionIdleMinutes" label="Session idle minutes">
        <Input
          id="sessionIdleMinutes"
          type="number"
          defaultValue={Number(values.sessionIdleMinutes ?? 30)}
          onBlur={(event) => save("sessionIdleMinutes", Number(event.target.value))}
        />
      </Field>
      <Field id="sessionAbsoluteHours" label="Session absolute hours">
        <Input
          id="sessionAbsoluteHours"
          type="number"
          defaultValue={Number(values.sessionAbsoluteHours ?? 12)}
          onBlur={(event) => save("sessionAbsoluteHours", Number(event.target.value))}
        />
      </Field>
      <Button type="button" variant="secondary" onClick={() => window.location.reload()}>
        Reload settings
      </Button>
    </div>
  )
}
