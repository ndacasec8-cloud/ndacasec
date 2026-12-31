"use client"

import { useState, type FormEvent } from "react"
import { useSearchParams } from "next/navigation"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input } from "@/ui/field"

export const SetPasswordForm = () => {
  const searchParams = useSearchParams()
  const token = searchParams.get("token") ?? ""
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [done, setDone] = useState(false)
  const [pending, setPending] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setPending(true)
    setError("")
    const response = await fetch("/api/set-password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token, password }),
    })
    const body = (await response.json()) as { error?: string }
    setPending(false)
    if (!response.ok) {
      setError(body.error ?? "This setup link is invalid or expired.")
      return
    }
    setDone(true)
  }

  if (!token) {
    return <Alert tone="error">This setup link is missing a token. Ask for a new invitation.</Alert>
  }
  if (done) {
    return <Alert tone="success">Password saved. You can sign in now.</Alert>
  }

  return (
    <form className="mt-6 max-w-md space-y-4" onSubmit={handleSubmit}>
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field
        id="password"
        label="New password"
        hint="At least 10 characters with upper case, lower case, a digit, and a symbol."
      >
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </Field>
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save password"}
      </Button>
    </form>
  )
}
