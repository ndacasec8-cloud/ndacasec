"use client"

import { useState, type FormEvent } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input } from "@/ui/field"

export const CustomiserForm = ({
  initial,
}: {
  initial: { shortName?: string; primaryColor?: string; centreName?: string }
}) => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const form = new FormData(event.currentTarget)
    const response = await fetch("/api/overlay", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        shortName: String(form.get("shortName") ?? ""),
        centreName: String(form.get("centreName") ?? ""),
        primaryColor: String(form.get("primaryColor") ?? ""),
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Overlay could not be saved")
      return
    }
    setMessage("School overlay saved.")
  }

  return (
    <form className="mt-6 grid max-w-xl gap-4" onSubmit={(event) => void submit(event)}>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field id="shortName" label="Short name">
        <Input id="shortName" name="shortName" defaultValue={initial.shortName ?? ""} required />
      </Field>
      <Field id="centreName" label="Centre name">
        <Input id="centreName" name="centreName" defaultValue={initial.centreName ?? ""} required />
      </Field>
      <Field id="primaryColor" label="Primary colour">
        <Input id="primaryColor" name="primaryColor" defaultValue={initial.primaryColor ?? ""} required />
      </Field>
      <Button type="submit">Save overlay</Button>
    </form>
  )
}
