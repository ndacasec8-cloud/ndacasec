"use client"

import { useState, type FormEvent } from "react"
import { Mail } from "lucide-react"
import { authClient } from "@/ui/auth-client"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input } from "@/ui/field"

export const ForgotPasswordForm = () => {
  const [email, setEmail] = useState("")
  const [done, setDone] = useState(false)
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setPending(true)
    setError("")
    const result = await authClient.requestPasswordReset({
      email,
      redirectTo: "/reset-password",
    })
    setPending(false)
    if (result.error) {
      setError("The reset request could not be sent. Try again later.")
      return
    }
    setDone(true)
  }

  if (done) {
    return (
      <Alert tone="success">
        If that email is registered, a reset link is on its way. The message does not say whether the
        account exists.
      </Alert>
    )
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field id="email" label="Email Address">
        <div className="relative">
          <Mail className="pointer-events-none absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-[var(--color-muted-foreground)]" aria-hidden="true" />
          <Input
            id="email"
            type="email"
            required
            placeholder="Enter your email"
            className="pl-10"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
      </Field>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Sending…" : "Send reset link"}
      </Button>
    </form>
  )
}
