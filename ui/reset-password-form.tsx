"use client"

import { useState, type FormEvent } from "react"
import { useSearchParams } from "next/navigation"
import { authClient } from "@/ui/auth-client"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field } from "@/ui/field"
import { PasswordInput } from "@/ui/password-input"

export const ResetPasswordForm = () => {
  const searchParams = useSearchParams()
  const token = searchParams.get("token") ?? ""
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [error, setError] = useState("")
  const [done, setDone] = useState(false)
  const [pending, setPending] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setPending(true)
    setError("")
    if (password !== confirmPassword) {
      setPending(false)
      setError("Passwords do not match.")
      return
    }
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
    <form className="space-y-5" onSubmit={handleSubmit}>
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field
        id="password"
        label="New Password"
        hint="At least 10 characters with upper case, lower case, a digit, and a symbol."
      >
        <PasswordInput
          id="password"
          required
          placeholder="Enter new password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </Field>
      <Field id="confirmPassword" label="Confirm Password">
        <PasswordInput
          id="confirmPassword"
          required
          placeholder="Confirm new password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
        />
      </Field>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Saving…" : "Update Password"}
      </Button>
    </form>
  )
}
