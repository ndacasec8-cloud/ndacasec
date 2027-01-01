"use client"

import { useState, type FormEvent } from "react"
import { Briefcase, GraduationCap, Users } from "lucide-react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select } from "@/ui/field"
import { PasswordInput } from "@/ui/password-input"

type RegisterFormProps = {
  departments: string[]
  levels: string[]
  employerSignup: boolean
}

export const RegisterForm = ({ departments, levels, employerSignup }: RegisterFormProps) => {
  const [role, setRole] = useState<"student" | "alumni" | "employer">("student")
  const [error, setError] = useState("")
  const [done, setDone] = useState(false)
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
    }
    if (role === "student") {
      Object.assign(payload, {
        fullName: form.get("fullName"),
        matricNumber: form.get("matricNumber"),
        department: form.get("department"),
        level: form.get("level"),
        email: form.get("email"),
      })
    } else if (role === "alumni") {
      Object.assign(payload, {
        fullName: form.get("fullName"),
        matricNumber: form.get("matricNumber"),
        graduationYear: Number(form.get("graduationYear")),
        email: form.get("email"),
      })
    } else {
      Object.assign(payload, {
        organisationName: form.get("organisationName"),
        cacNumber: form.get("cacNumber"),
        officialEmail: form.get("officialEmail"),
        contactPerson: form.get("contactPerson"),
        phone: form.get("phone"),
        industry: form.get("industry"),
        address: form.get("address"),
      })
    }
    const response = await fetch("/api/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    })
    const body = (await response.json()) as { error?: string }
    setPending(false)
    if (!response.ok) {
      setError(body.error ?? "Registration failed")
      return
    }
    setDone(true)
  }

  if (done) {
    return (
      <Alert tone="success">
        Registration received. Check your email for a verification link before signing in.
      </Alert>
    )
  }

  const roles = [
    { id: "student" as const, label: "Student", icon: GraduationCap },
    { id: "alumni" as const, label: "Alumni", icon: Users },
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
                selected ? "bg-white text-[var(--color-primary)] shadow-sm" : "text-gray-500"
              }`}
              onClick={() => setRole(item.id)}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {item.label}
            </button>
          )
        })}
      </div>
      <input type="hidden" name="role" value={role} />
      {role !== "employer" ? (
        <>
          <Field id="fullName" label="Full name">
            <Input id="fullName" name="fullName" required placeholder="Enter your full name" />
          </Field>
          <Field id="matricNumber" label="Matric number">
            <Input id="matricNumber" name="matricNumber" required placeholder="Enter your matric number" />
          </Field>
        </>
      ) : null}
      {role === "student" ? (
        <>
          <Field id="department" label="Department">
            <Select id="department" name="department" required>
              {departments.map((department) => (
                <option key={department} value={department}>
                  {department}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="level" label="Level">
            <Select id="level" name="level" required>
              {levels.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="email" label="Email">
            <Input id="email" name="email" type="email" required placeholder="you@example.com" />
          </Field>
        </>
      ) : null}
      {role === "alumni" ? (
        <>
          <Field id="graduationYear" label="Graduation year">
            <Input id="graduationYear" name="graduationYear" type="number" required placeholder="2024" />
          </Field>
          <Field id="email" label="Email">
            <Input id="email" name="email" type="email" required placeholder="you@example.com" />
          </Field>
        </>
      ) : null}
      {role === "employer" ? (
        <>
          <Field id="organisationName" label="Organisation name">
            <Input id="organisationName" name="organisationName" required placeholder="Organisation name" />
          </Field>
          <Field id="cacNumber" label="CAC number">
            <Input id="cacNumber" name="cacNumber" required placeholder="CAC number" />
          </Field>
          <Field id="officialEmail" label="Official email">
            <Input id="officialEmail" name="officialEmail" type="email" required placeholder="office@example.com" />
          </Field>
          <Field id="contactPerson" label="Contact person">
            <Input id="contactPerson" name="contactPerson" required placeholder="Contact person" />
          </Field>
          <Field id="phone" label="Phone">
            <Input id="phone" name="phone" placeholder="Phone" />
          </Field>
          <Field id="industry" label="Industry">
            <Input id="industry" name="industry" placeholder="Industry" />
          </Field>
          <Field id="address" label="Address">
            <Input id="address" name="address" placeholder="Address" />
          </Field>
        </>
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
          I have read the privacy notice and consent to the use of my information for career-centre
          services.
        </span>
      </label>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Creating account…" : "Create account"}
      </Button>
    </form>
  )
}
