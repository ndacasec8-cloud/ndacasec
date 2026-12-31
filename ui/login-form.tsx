"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { authClient } from "@/ui/auth-client"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input } from "@/ui/field"

export const LoginForm = () => {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setPending(true)
    setError("")
    const result = await authClient.signIn.email({ email, password })
    if (result.error) {
      setPending(false)
      setError(result.error.message ?? "Sign-in failed. Check your email and password.")
      return
    }
    const me = await fetch("/api/account/me")
    if (!me.ok) {
      setPending(false)
      setError("This account cannot open restricted functions yet.")
      return
    }
    const body = (await me.json()) as { home: string }
    router.push(body.home)
    router.refresh()
  }

  return (
    <form className="mt-6 max-w-md space-y-4" onSubmit={handleSubmit}>
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field id="email" label="Email">
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </Field>
      <Field id="password" label="Password">
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </Field>
      <Button type="submit" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  )
}
