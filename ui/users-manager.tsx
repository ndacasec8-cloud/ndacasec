"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select } from "@/ui/field"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

export type AdminUserRow = {
  id: string
  fullName: string
  email: string
  role: string
  status: string
  matricNumber?: string | null
  department?: string | null
  level?: string | null
  createdAt?: string
}

const ROLES = [
  "student",
  "alumni",
  "employer",
  "counsellor",
  "casec_admin",
  "system_admin",
] as const

const STATUSES = [
  "active",
  "pending_verification",
  "unverified",
  "rejected",
  "suspended",
  "deactivated",
] as const

export const UsersManager = ({
  initialRows,
  initialTotal,
  canManageRoles,
}: {
  initialRows: AdminUserRow[]
  initialTotal: number
  canManageRoles: boolean
}) => {
  const [rows, setRows] = useState<AdminUserRow[]>(initialRows)
  const [total, setTotal] = useState(initialTotal)
  const [page, setPage] = useState(1)
  const [query, setQuery] = useState("")
  const [roleFilter, setRoleFilter] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [selected, setSelected] = useState<AdminUserRow | null>(null)
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteRole, setInviteRole] = useState<"counsellor" | "casec_admin" | "system_admin">("counsellor")
  const [gradYear, setGradYear] = useState(String(new Date().getFullYear()))
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const fetchUsers = async (nextPage = 1, nextQuery = query, nextRole = roleFilter, nextStatus = statusFilter) => {
    setBusy(true)
    setError("")
    const params = new URLSearchParams({ page: String(nextPage), pageSize: "20" })
    if (nextQuery.trim()) params.set("query", nextQuery.trim())
    if (nextRole) params.set("role", nextRole)
    if (nextStatus) params.set("status", nextStatus)
    const response = await fetch(`/api/admin/users?${params.toString()}`)
    const body = (await response.json()) as { rows?: AdminUserRow[]; total?: number; page?: number; error?: string }
    setBusy(false)
    if (!response.ok) {
      setError(body.error ?? "Could not load users")
      return
    }
    setRows(body.rows ?? [])
    setTotal(body.total ?? 0)
    setPage(body.page ?? nextPage)
  }

  const updateStatus = async (accountId: string, status: "active" | "suspended" | "deactivated") => {
    setError("")
    setMessage("")
    const response = await fetch(`/api/admin/users/${accountId}/status`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not update account status")
      return
    }
    setMessage(`Account status changed to ${status}.`)
    await fetchUsers(page)
    if (selected?.id === accountId) setSelected({ ...selected, status })
  }

  const changeRole = async (accountId: string, role: string) => {
    setError("")
    setMessage("")
    const response = await fetch("/api/admin/roles", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ accountId, role }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not change user role")
      return
    }
    setMessage(`Role updated to ${role}.`)
    await fetchUsers(page)
    if (selected?.id === accountId) setSelected({ ...selected, role })
  }

  const convertToAlumni = async (accountId: string) => {
    setError("")
    setMessage("")
    const response = await fetch("/api/admin/alumni/convert", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ accountId, graduationYear: Number(gradYear) }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not convert student to alumni")
      return
    }
    setMessage("Student converted to alumni.")
    await fetchUsers(page)
    if (selected?.id === accountId) setSelected({ ...selected, role: "alumni" })
  }

  const sendInvite = async () => {
    setError("")
    setMessage("")
    if (!inviteEmail.trim()) {
      setError("Enter an email address to invite.")
      return
    }
    const response = await fetch("/api/admin/invitations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: inviteEmail.trim(), role: inviteRole }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not send invitation")
      return
    }
    setMessage(`Staff invitation sent to ${inviteEmail.trim()} (${inviteRole}).`)
    setInviteEmail("")
  }

  const totalPages = Math.max(1, Math.ceil(total / 20))

  return (
    <div className="space-y-6">
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}

      <section className="rounded-xl border border-gray-200 bg-white p-4">
        <h2 className="mb-3 text-base font-semibold text-gray-900">Invite staff member</h2>
        <div className="grid gap-3 md:grid-cols-[1fr_220px_auto] md:items-end">
          <Field id="invite-email" label="Staff email">
            <Input
              id="invite-email"
              type="email"
              placeholder="staff@school.edu.ng"
              value={inviteEmail}
              onChange={(event) => setInviteEmail(event.target.value)}
            />
          </Field>
          <Field id="invite-role" label="Staff role">
            <Select
              id="invite-role"
              value={inviteRole}
              onChange={(event) => setInviteRole(event.target.value as "counsellor" | "casec_admin" | "system_admin")}
            >
              <option value="counsellor">Counsellor</option>
              <option value="casec_admin">Centre Administrator</option>
              <option value="system_admin">System Administrator</option>
            </Select>
          </Field>
          <Button type="button" onClick={() => void sendInvite()}>
            Send invitation
          </Button>
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_180px_180px_auto] md:items-end">
          <Field id="user-search" label="Search users">
            <Input
              id="user-search"
              placeholder="Name, email, or matric number"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") void fetchUsers(1)
              }}
            />
          </Field>
          <Field id="role-filter" label="Role">
            <Select
              id="role-filter"
              value={roleFilter}
              onChange={(event) => {
                const next = event.target.value
                setRoleFilter(next)
                void fetchUsers(1, query, next, statusFilter)
              }}
            >
              <option value="">All roles</option>
              {ROLES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="status-filter" label="Status">
            <Select
              id="status-filter"
              value={statusFilter}
              onChange={(event) => {
                const next = event.target.value
                setStatusFilter(next)
                void fetchUsers(1, query, roleFilter, next)
              }}
            >
              <option value="">All statuses</option>
              {STATUSES.map((item) => (
                <option key={item} value={item}>
                  {item.replaceAll("_", " ")}
                </option>
              ))}
            </Select>
          </Field>
          <Button type="button" onClick={() => void fetchUsers(1)} disabled={busy}>
            {busy ? "Searching..." : "Search"}
          </Button>
        </div>
      </section>

      {selected ? (
        <section className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-gray-900">{selected.fullName}</h3>
              <p className="text-sm text-gray-600">
                {selected.email} · {selected.role} · <StatusBadge status={selected.status} />
              </p>
              <p className="mt-1 text-xs text-gray-500">
                {selected.matricNumber ? `Matric: ${selected.matricNumber} · ` : ""}
                {selected.department ? `Department: ${selected.department} · ` : ""}
                {selected.level ? `Level: ${selected.level}` : ""}
              </p>
            </div>
            <Button type="button" variant="secondary" onClick={() => setSelected(null)}>
              Close
            </Button>
          </div>
          <div className="mt-4 flex flex-wrap items-end gap-3">
            {selected.status !== "active" ? (
              <Button type="button" onClick={() => void updateStatus(selected.id, "active")}>
                Activate
              </Button>
            ) : null}
            {selected.status !== "suspended" ? (
              <Button type="button" variant="secondary" onClick={() => void updateStatus(selected.id, "suspended")}>
                Suspend
              </Button>
            ) : null}
            {selected.status !== "deactivated" ? (
              <Button type="button" variant="secondary" onClick={() => void updateStatus(selected.id, "deactivated")}>
                Deactivate
              </Button>
            ) : null}
            {canManageRoles ? (
              <div className="flex items-end gap-2">
                <Field id="detail-role" label="Change role">
                  <Select
                    id="detail-role"
                    value={selected.role}
                    onChange={(event) => void changeRole(selected.id, event.target.value)}
                  >
                    {ROLES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            ) : null}
            {selected.role === "student" ? (
              <div className="flex items-end gap-2">
                <Field id="grad-year" label="Graduation year">
                  <Input
                    id="grad-year"
                    type="number"
                    className="w-28"
                    value={gradYear}
                    onChange={(event) => setGradYear(event.target.value)}
                  />
                </Field>
                <Button type="button" variant="secondary" onClick={() => void convertToAlumni(selected.id)}>
                  Convert to alumni
                </Button>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      <Table headers={["Name", "Email", "Role", "Status", "Actions"]}>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={5} className="px-3 py-6 text-center text-sm text-gray-500">
              No matching users found.
            </td>
          </tr>
        ) : (
          rows.map((row) => (
            <tr key={row.id} className="border-t border-[var(--color-border)]">
              <td className="px-3 py-3 font-medium text-gray-900">{row.fullName}</td>
              <td className="px-3 py-3 text-gray-600">{row.email}</td>
              <td className="px-3 py-3">{row.role}</td>
              <td className="px-3 py-3">
                <StatusBadge status={row.status} />
              </td>
              <td className="px-3 py-3">
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="secondary" onClick={() => setSelected(row)}>
                    Manage
                  </Button>
                </div>
              </td>
            </tr>
          ))
        )}
      </Table>

      <div className="flex items-center justify-between text-sm text-gray-600">
        <span>
          Showing page {page} of {totalPages} ({total} total users)
        </span>
        <div className="flex gap-2">
          <Button type="button" variant="secondary" disabled={page <= 1 || busy} onClick={() => void fetchUsers(page - 1)}>
            Previous
          </Button>
          <Button type="button" variant="secondary" disabled={page >= totalPages || busy} onClick={() => void fetchUsers(page + 1)}>
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}
