"use client"

import Link from "next/link"
import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Select } from "@/ui/field"

const ROLES = [
  "student",
  "alumni",
  "employer",
  "counsellor",
  "casec_admin",
  "system_admin",
] as const

const PERMISSION_GROUPS: {
  group: string
  items: { key: string; label: string; description: string }[]
}[] = [
  {
    group: "Account & Personal",
    items: [
      { key: "session.self", label: "Sign in & session", description: "Maintain own login session" },
      { key: "account.self", label: "Manage own account", description: "Update name, phone, and password" },
      { key: "notification.self", label: "View notifications", description: "Read own in-portal notifications" },
      { key: "document.self", label: "Manage own documents", description: "Upload and download own private files" },
      { key: "profile.self", label: "Edit own profile", description: "Complete student or alumni profile" },
    ],
  },
  {
    group: "Opportunities & Applications",
    items: [
      { key: "opportunity.read_open", label: "Browse open opportunities", description: "View published jobs and internships" },
      { key: "application.self", label: "Apply for opportunities", description: "Submit and withdraw own applications" },
      { key: "organisation.self", label: "Manage employer organisation", description: "Edit company profile and CAC pack" },
      { key: "opportunity.own", label: "Post employer opportunities", description: "Create and edit own listings" },
      { key: "application.own_opportunity", label: "Review own applicants", description: "View and shortlist applicants" },
      { key: "interview.own", label: "Schedule interviews", description: "Invite shortlisted applicants to interviews" },
    ],
  },
  {
    group: "Counselling, CV & Campus",
    items: [
      { key: "booking.self", label: "Book counselling", description: "Request counselling appointments" },
      { key: "siwes.self", label: "Industrial training (SIWES)", description: "Submit placement requests and logbooks" },
      { key: "siwes.evaluate_assigned", label: "Evaluate assigned SIWES", description: "Employer evaluation of assigned students" },
      { key: "cv.self", label: "Use CV builder", description: "Create and export structured CVs" },
      { key: "clinic.self", label: "Submit to CV clinic", description: "Send CVs for staff review" },
      { key: "directory.self", label: "Alumni directory", description: "Appear in and browse alumni connect" },
      { key: "mentoring.self", label: "Alumni mentoring", description: "Offer or request mentoring" },
      { key: "outcome.self", label: "Outcome surveys", description: "Submit graduate destination updates" },
    ],
  },
  {
    group: "Counsellor Operations",
    items: [
      { key: "booking.manage", label: "Manage counselling bookings", description: "Approve, reschedule, or complete sessions" },
      { key: "case_note.write", label: "Write case notes", description: "Record private counselling notes" },
      { key: "at_risk.manage", label: "Flag at-risk students", description: "Set or clear at-risk indicators" },
      { key: "clinic.review", label: "Review CV clinic", description: "Claim and review student CV submissions" },
    ],
  },
  {
    group: "Centre Administration",
    items: [
      { key: "admin.access", label: "Access admin portal", description: "Open the /admin workspace" },
      { key: "document.read_any", label: "View review documents", description: "Open verification and CAC documents" },
      { key: "users.manage", label: "Manage users & verification", description: "Suspend users, invite staff, import CSVs" },
      { key: "employers.manage", label: "Approve employers", description: "Review and approve/reject organisations" },
      { key: "opportunities.manage", label: "Moderate opportunities", description: "Approve, pause, or publish listings" },
      { key: "applications.oversee", label: "Oversee applications", description: "View applications and grant deadline exceptions" },
      { key: "content.manage", label: "Manage content", description: "Publish events, resources, pages, and notices" },
      { key: "reports.read", label: "View & export reports", description: "Generate CSV and PDF centre reports" },
      { key: "audit.read", label: "Read audit trail", description: "Inspect security and administrative logs" },
      { key: "categories.manage", label: "Manage categories", description: "Add and maintain opportunity categories" },
    ],
  },
  {
    group: "System Administration",
    items: [
      { key: "system.access", label: "Access system portal", description: "Open the /system workspace" },
      { key: "settings.read", label: "View system settings", description: "Read portal configuration switches" },
      { key: "settings.write", label: "Edit settings & customiser", description: "Change system settings and school overlay" },
      { key: "roles.manage", label: "Manage roles & permissions", description: "Edit role permission sets and assign roles" },
    ],
  },
]

export const RolesForm = ({ initialPermissions }: { initialPermissions: string[] }) => {
  const [role, setRole] = useState<(typeof ROLES)[number]>("student")
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>(initialPermissions)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const loadRole = async (nextRole: (typeof ROLES)[number]) => {
    setRole(nextRole)
    setError("")
    const response = await fetch(`/api/admin/roles?role=${nextRole}`)
    const body = (await response.json()) as { permissions?: string[]; error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not load permissions")
      return
    }
    setSelectedPermissions(body.permissions ?? [])
  }

  const togglePermission = (key: string) => {
    setSelectedPermissions((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    )
  }

  const savePermissions = async () => {
    setError("")
    setMessage("")
    const response = await fetch("/api/admin/roles", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ role, permissions: selectedPermissions }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Permissions could not be saved")
      return
    }
    setMessage(`Saved ${selectedPermissions.length} permissions for ${role}.`)
  }

  return (
    <div className="space-y-8">
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}

      <section className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-[240px]">
            <h2 className="text-xl font-semibold text-[var(--color-heading)]">Role permissions</h2>
            <p className="type-help">Choose a role and check the permissions it should have.</p>
          </div>
          <div className="w-60">
            <Field id="role" label="Role">
              <Select
                id="role"
                value={role}
                onChange={(event) => void loadRole(event.target.value as (typeof ROLES)[number])}
              >
                {ROLES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {PERMISSION_GROUPS.map((group) => (
            <div key={group.group} className="rounded-lg border border-[var(--color-border)] p-4">
              <h3 className="mb-3 text-sm font-semibold text-[var(--color-heading)]">{group.group}</h3>
              <div className="space-y-2.5">
                {group.items.map((item) => (
                  <label key={item.key} className="flex cursor-pointer items-start gap-2.5">
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4"
                      checked={selectedPermissions.includes(item.key)}
                      onChange={() => togglePermission(item.key)}
                    />
                    <span>
                      <span className="block text-sm font-medium text-[var(--color-heading)]">{item.label}</span>
                      <span className="block type-help">{item.description}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>

        <Button type="button" onClick={() => void savePermissions()}>
          Save permissions for {role}
        </Button>
      </section>

      <p className="type-help">
        To change one person&apos;s role, open them in{" "}
        <Link href="/admin/users" className="font-medium text-[var(--color-primary)] underline">Users</Link>.
      </p>
    </div>
  )
}
