"use client"

import { useEffect, useState, type FormEvent } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input } from "@/ui/field"

export const OtpForm = ({ initialEmail }: { initialEmail: string }) => {
  const [email, setEmail] = useState(initialEmail)
  const [otp, setOtp] = useState("")
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const [pending, setPending] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  const verify = async (event: FormEvent) => {
    event.preventDefault()
    setPending(true)
    setError("")
    const response = await fetch("/api/otp/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, otp }),
    })
    const body = (await response.json()) as { error?: string; home?: string }
    setPending(false)
    if (!response.ok) {
      setError(body.error ?? "Verification failed")
      return
    }
    const next = new URLSearchParams(window.location.search).get("next")
    const safe = next && next.startsWith("/") && !next.startsWith("//") ? next : null
    const home = body.home ?? "/account"
    window.location.assign(home.includes("complete-profile") && safe ? `${home}?next=${encodeURIComponent(safe)}` : (safe ?? home))
  }

  const resend = async () => {
    setError("")
    setMessage("")
    const response = await fetch("/api/otp/resend", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "The code could not be resent")
      return
    }
    setMessage("If that email still needs verification, a new code is on its way.")
    setCooldown(60)
  }

  return (
    <form className="space-y-4" onSubmit={verify}>
      {error ? <Alert tone="error">{error}</Alert> : null}
      {message ? <Alert tone="success">{message}</Alert> : null}
      <Field id="email" label="Email">
        <Input
          id="email"
          name="email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </Field>
      <Field id="otp" label="Verification code">
        <Input
          id="otp"
          name="otp"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6}"
          maxLength={6}
          required
          placeholder="6-digit code"
          value={otp}
          onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
        />
      </Field>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Checking…" : "Verify email"}
      </Button>
      <Button
        type="button"
        variant="secondary"
        className="w-full"
        disabled={cooldown > 0}
        onClick={() => void resend()}
      >
        {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
      </Button>
    </form>
  )
}
