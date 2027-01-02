"use client"

import Link from "next/link"
import { useState, type FormEvent } from "react"
import { authClient } from "@/ui/auth-client"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input } from "@/ui/field"
import { PasswordInput } from "@/ui/password-input"
import { safeNextPath, withNext } from "@/ui/safe-next"

export const LoginForm = ({ nextPath = "" }: { nextPath?: string }) => {
  const next = safeNextPath(nextPath)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [rememberMe, setRememberMe] = useState(true)
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setPending(true)
    setError("")
    const result = await authClient.signIn.email({ email, password, rememberMe })
    if (result.error) {
      setPending(false)
      const message = result.error.message ?? "Sign-in failed. Check your email and password."
      if (/verif/i.test(message)) {
        await fetch("/api/otp/resend", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email }),
        }).catch(() => undefined)
        window.location.assign(withNext(`/verify-email?email=${encodeURIComponent(email)}`, next))
        return
      }
      setError(message)
      return
    }
    const me = await fetch("/api/account/me")
    if (!me.ok) {
      setPending(false)
      setError("This account cannot open restricted functions yet.")
      return
    }
    const body = (await me.json()) as { home: string }
    const destination = body.home.includes("complete-profile") ? withNext(body.home, next) : (next ?? body.home)
    window.location.assign(destination)
  }

  return (
    <form className="space-y-5" method="post" onSubmit={handleSubmit}>
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field id="email" label="Email Address">
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          placeholder="Enter your email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </Field>
      <Field id="password" label="Password">
        <PasswordInput
          id="password"
          name="password"
          autoComplete="current-password"
          required
          placeholder="Enter your password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </Field>
      <div className="flex items-center justify-between gap-3">
        <label className="flex min-h-11 cursor-pointer items-center gap-2 type-help">
          <input
            id="rememberMe"
            name="rememberMe"
            type="checkbox"
            checked={rememberMe}
            onChange={(event) => setRememberMe(event.target.checked)}
            className="h-4 w-4 rounded border-[var(--color-border)] text-[var(--color-primary)]"
          />
          Remember me
        </label>
        <Link href="/forgot-password" className="text-sm font-semibold text-[var(--color-link)] hover:text-[var(--color-primary-dark)]">
          Forgot password?
        </Link>
      </div>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Processing..." : "Secure Login"}
      </Button>
    </form>
  )
}
