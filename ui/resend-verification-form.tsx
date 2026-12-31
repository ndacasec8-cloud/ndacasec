"use client"

import { useState, type FormEvent } from "react"
import { authClient } from "@/ui/auth-client"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input } from "@/ui/field"

export const ResendVerificationForm = () => {
  const [email, setEmail] = useState("")
  const [done, setDone] = useState(false)
  const [pending, setPending] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setPending(true)
    await authClient.sendVerificationEmail({ email, callbackURL: "/login" })
    setPending(false)
    setDone(true)
  }

  if (done) {
    return (
      <Alert tone="success">
        If that email still needs verification, a new link is on its way.
      </Alert>
    )
  }

  return (
    <form className="mt-6 max-w-md space-y-4" onSubmit={handleSubmit}>
      <Field id="email" label="Email">
        <Input
          id="email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </Field>
      <Button type="submit" disabled={pending}>
        {pending ? "Sending…" : "Resend verification email"}
      </Button>
    </form>
  )
}
