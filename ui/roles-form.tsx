"use client"

import { useState } from "react"
import Link from "next/link"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select } from "@/ui/field"

const ROLES = [
  "student",
  "alumni",
  "employer",
  "counsellor",
  "casec_admin",
  "system_admin",
] as const

export const RolesForm = ({ initialPermissions }: { initialPermissions: string[] }) => {
  const [role, setRole] = useState<(typeof ROLES)[number]>("student")
  const [permissions, setPermissions] = useState(initialPermissions.join(", "))
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const loadRole = async (nextRole: (typeof ROLES)[number]) => {
    setRole(nextRole)
    const response = await fetch(`/api/admin/roles?role=${nextRole}`)
    const body = (await response.json()) as { permissions?: string[]; error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not load permissions")
      return
    }
    setPermissions((body.permissions ?? []).join(", "))
  }

  const savePermissions = async () => {
    setError("")
    setMessage("")
    const response = await fetch("/api/admin/roles", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        role,
        permissions: permissions
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Permissions could not be saved")
      return
    }
    setMessage("Permissions saved.")
  }

  return (
    <div className="space-y-8">
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Role permissions</h2>
        <Field id="role" label="Role">
          <Select
            id="role"
            value={role}
            onChange={(event) => loadRole(event.target.value as (typeof ROLES)[number])}
          >
            {ROLES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="permissions" label="Permissions" hint="Comma-separated permission names.">
          <Input
            id="permissions"
            value={permissions}
            onChange={(event) => setPermissions(event.target.value)}
          />
        </Field>
        <Button type="button" onClick={savePermissions}>
          Save permissions
        </Button>
      </section>
      <p className="text-sm text-gray-700">
        To change one person&apos;s role, open them in{" "}
        <Link href="/admin/users" className="font-medium text-[var(--color-primary)] underline">Users</Link>.
      </p>
    </div>
  )
}
