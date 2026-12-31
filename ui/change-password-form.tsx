"use client"

import { useState, type FormEvent } from "react"
import { authClient } from "@/ui/auth-client"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input } from "@/ui/field"

export const ChangePasswordForm = () => {
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [error, setError] = useState("")
  const [done, setDone] = useState(false)
  const [pending, setPending] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setPending(true)
    setError("")
    const result = await authClient.changePassword({
      currentPassword,
      newPassword,
      revokeOtherSessions: true,
    })
    setPending(false)
    if (result.error) {
      setError(result.error.message ?? "Password could not be changed.")
      return
    }
    setDone(true)
    setCurrentPassword("")
    setNewPassword("")
  }

  return (
    <form className="mt-6 max-w-md space-y-4" onSubmit={handleSubmit}>
      {done ? <Alert tone="success">Password changed. Other sessions were signed out.</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field id="current-password" label="Current password">
        <Input
          id="current-password"
          type="password"
          required
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
        />
      </Field>
      <Field
        id="new-password"
        label="New password"
        hint="At least 10 characters with upper case, lower case, a digit, and a symbol."
      >
        <Input
          id="new-password"
          type="password"
          required
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
        />
      </Field>
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Change password"}
      </Button>
    </form>
  )
}
