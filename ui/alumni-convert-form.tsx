"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input } from "@/ui/field"

export const AlumniConvertForm = ({ accountId, name }: { accountId: string; name: string }) => {
  const router = useRouter()
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    const year = Number(new FormData(event.currentTarget).get("graduationYear"))
    if (!Number.isInteger(year) || year < 1950 || year > 2100) {
      setError("Enter the graduation year.")
      return
    }
    setBusy(true)
    const response = await fetch("/api/admin/alumni/convert", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ accountId, graduationYear: year }),
    })
    const body = (await response.json()) as { error?: string }
    setBusy(false)
    if (!response.ok) {
      setError(body.error ?? "The account could not be converted")
      return
    }
    router.refresh()
  }

  return (
    <form className="grid max-w-sm gap-3" onSubmit={(event) => void submit(event)}>
      {error ? <Alert tone="error">{error}</Alert> : null}
      <p className="text-sm text-gray-700">
        Use this after {name} has graduated. Their student profile is copied to a graduate profile, and they are told.
      </p>
      <Field id="graduationYear" label="Graduation year">
        <Input id="graduationYear" name="graduationYear" inputMode="numeric" required defaultValue={String(new Date().getFullYear())} />
      </Field>
      <Button type="submit" disabled={busy}>{busy ? "Converting…" : "Convert to graduate"}</Button>
    </form>
  )
}
