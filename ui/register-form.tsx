"use client"

import { useState, type FormEvent } from "react"
import { Briefcase, GraduationCap } from "lucide-react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input } from "@/ui/field"
import { PasswordInput } from "@/ui/password-input"

type RegisterFormProps = {
  employerSignup: boolean
}

export const RegisterForm = ({ employerSignup }: RegisterFormProps) => {
  const [role, setRole] = useState<"student" | "employer">("student")
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPending(true)
    setError("")
    const form = new FormData(event.currentTarget)
    const payload: Record<string, unknown> = {
      role,
      privacyAccepted: form.get("privacyAccepted") === "on",
      password: String(form.get("password") ?? ""),
      email: String(form.get("email") ?? ""),
    }
    if (role === "student") {
      payload.fullName = form.get("fullName")
    } else {
      payload.organisationName = form.get("organisationName")
      payload.phone = form.get("phone")
    }
    const response = await fetch("/api/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    })
    const body = (await response.json()) as { error?: string; email?: string }
    setPending(false)
    if (!response.ok) {
      setError(body.error ?? "Registration failed")
      return
    }
    const email = encodeURIComponent(body.email ?? String(payload.email ?? ""))
    window.location.assign(`/verify-email?email=${email}`)
  }

  const roles = [
    { id: "student" as const, label: "Student", icon: GraduationCap },
    ...(employerSignup ? [{ id: "employer" as const, label: "Employer", icon: Briefcase }] : []),
  ]

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      {error ? <Alert tone="error">{error}</Alert> : null}
      <div className="flex rounded-xl bg-gray-100 p-1" role="tablist" aria-label="Account type">
        {roles.map((item) => {
          const Icon = item.icon
          const selected = role === item.id
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg text-sm font-bold ${
                selected ? "bg-[var(--color-card)] text-[var(--color-primary)] shadow-sm" : "text-[var(--color-muted-foreground)]"
              }`}
              onClick={() => setRole(item.id)}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {item.label}
            </button>
          )
        })}
      </div>
      {role === "student" ? (
        <Field id="fullName" label="Full name">
          <Input id="fullName" name="fullName" required placeholder="Enter your full name" />
        </Field>
      ) : (
        <>
          <Field id="organisationName" label="Organisation name">
            <Input
              id="organisationName"
              name="organisationName"
              required
              placeholder="Enter the organisation name"
            />
          </Field>
        </>
      )}
      <Field id="email" label="Email">
        <Input id="email" name="email" type="email" required placeholder="you@example.com" />
      </Field>
      {role === "employer" ? (
        <Field id="phone" label="Phone number" hint="Nigerian number, starting with 0 or +234.">
          <Input id="phone" name="phone" required placeholder="0803 000 0000" />
        </Field>
      ) : null}
      <Field
        id="password"
        label="Password"
        hint="At least 10 characters with upper case, lower case, a digit, and a symbol."
      >
        <PasswordInput id="password" name="password" required placeholder="Create a password" />
      </Field>
      <label className="flex min-h-11 items-start gap-3">
        <input id="privacyAccepted" name="privacyAccepted" type="checkbox" required className="mt-1" />
        <span>
          I have read the{" "}
          <a href="/privacy" className="underline">
            privacy notice
          </a>{" "}
          and consent to the use of my information for career-centre services.
        </span>
      </label>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Creating account…" : "Create account"}
      </Button>
    </form>
  )
}
