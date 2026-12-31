"use client"

import { useState, type FormEvent } from "react"
import { useSearchParams } from "next/navigation"
import { authClient } from "@/ui/auth-client"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input } from "@/ui/field"

export const ResetPasswordForm = () => {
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
    const result = await authClient.resetPassword({ newPassword: password, token })
    setPending(false)
    if (result.error) {
      setError(result.error.message ?? "The reset link is invalid or expired.")
      return
    }
    setDone(true)
  }

  if (!token) {
    return <Alert tone="error">This reset link is missing a token. Request a new email.</Alert>
  }
  if (done) {
    return <Alert tone="success">Password updated. You can sign in with the new password.</Alert>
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
          type="password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </Field>
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Set new password"}
      </Button>
    </form>
  )
}
