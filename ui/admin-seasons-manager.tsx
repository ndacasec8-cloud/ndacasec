"use client"

import Link from "next/link"
import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input } from "@/ui/field"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

export type SeasonRow = {
  id: string
  name: string
  status: string
  startsAt: string
  endsAt: string
}

const splitList = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)

export const AdminSeasonsManager = ({
  initialRows,
  employers,
}: {
  initialRows: SeasonRow[]
  employers: { id: string; name: string }[]
}) => {
  const [rows, setRows] = useState(initialRows)
  const [name, setName] = useState("")
  const [startsAt, setStartsAt] = useState("")
  const [endsAt, setEndsAt] = useState("")
  const [departments, setDepartments] = useState("")
  const [levels, setLevels] = useState("")
  const [minCgpa, setMinCgpa] = useState("")
  const [graduationYear, setGraduationYear] = useState("")
  const [roles, setRoles] = useState<string[]>(["student"])
  const [organisationIds, setOrganisationIds] = useState<string[]>([])
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const create = async () => {
    setError("")
    setMessage("")
    const response = await fetch("/api/seasons", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name,
        startsAt: startsAt ? new Date(startsAt).toISOString() : new Date().toISOString(),
        endsAt: endsAt ? new Date(endsAt).toISOString() : new Date(Date.now() + 30 * 86400000).toISOString(),
        organisationIds,
        eligibility: {
          ...(splitList(departments).length ? { departments: splitList(departments) } : {}),
          ...(splitList(levels).length ? { levels: splitList(levels) } : {}),
          ...(minCgpa ? { minCgpa: Number(minCgpa) } : {}),
          ...(graduationYear ? { graduationYear: Number(graduationYear) } : {}),
          ...(roles.length ? { roles } : {}),
        },
      }),
    })
    const body = (await response.json()) as SeasonRow & { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not create trainee season")
      return
    }
    setRows((current) => [body, ...current])
    setName("")
    setMessage("Trainee season created.")
  }

  const closeSeason = async (id: string) => {
    setError("")
    setMessage("")
    const response = await fetch(`/api/seasons/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "close" }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not close season")
      return
    }
    setRows((current) => current.map((row) => (row.id === id ? { ...row, status: "closed" } : row)))
    setMessage("Trainee season closed.")
  }

  return (
    <div className="space-y-6">
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}

      <section className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
        <h2 className="text-base font-semibold text-[var(--color-heading)]">Create graduate-trainee season</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <Field id="season-name" label="Season name">
            <Input id="season-name" placeholder="e.g. 2027 Bank & Telco Trainee" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field id="season-start" label="Opens on">
            <Input id="season-start" type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
          </Field>
          <Field id="season-end" label="Closes on">
            <Input id="season-end" type="date" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
          </Field>
          <Field id="season-depts" label="Eligible departments (comma-separated)">
            <Input id="season-depts" placeholder="Optional" value={departments} onChange={(e) => setDepartments(e.target.value)} />
          </Field>
          <Field id="season-levels" label="Eligible levels (comma-separated)">
            <Input id="season-levels" placeholder="Optional" value={levels} onChange={(e) => setLevels(e.target.value)} />
          </Field>
          <Field id="season-cgpa" label="Minimum CGPA">
            <Input id="season-cgpa" type="number" step="0.1" placeholder="Optional" value={minCgpa} onChange={(e) => setMinCgpa(e.target.value)} />
          </Field>
          <Field id="season-year" label="Graduation year">
            <Input id="season-year" type="number" placeholder="Optional" value={graduationYear} onChange={(e) => setGraduationYear(e.target.value)} />
          </Field>
        </div>
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-[var(--color-heading)]">Who can apply</legend>
          {(["student", "alumni"] as const).map((role) => (
            <label key={role} className="flex min-h-11 items-center gap-2 text-sm text-[var(--color-foreground)]">
              <input
                type="checkbox"
                checked={roles.includes(role)}
                onChange={(event) =>
                  setRoles((current) => (event.target.checked ? [...current, role] : current.filter((item) => item !== role)))
                }
              />
              {role === "student" ? "Students" : "Graduates"}
            </label>
          ))}
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-[var(--color-heading)]">Participating employers</legend>
          {employers.length === 0 ? (
            <p className="type-help">No approved employer is available yet.</p>
          ) : (
            employers.map((employer) => (
              <label key={employer.id} className="flex min-h-11 items-center gap-2 text-sm text-[var(--color-foreground)]">
                <input
                  type="checkbox"
                  checked={organisationIds.includes(employer.id)}
                  onChange={(event) =>
                    setOrganisationIds((current) =>
                      event.target.checked ? [...current, employer.id] : current.filter((id) => id !== employer.id),
                    )
                  }
                />
                {employer.name}
              </label>
            ))
          )}
        </fieldset>
        <Button type="button" onClick={() => void create()}>
          Create season
        </Button>
      </section>

      <Table headers={["Season", "Window", "Status", "Action"]}>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={4} className="px-3 py-6 text-center type-help">
              No trainee seasons found.
            </td>
          </tr>
        ) : (
          rows.map((row) => (
            <tr key={row.id} className="border-t border-[var(--color-border)]">
              <td className="px-3 py-3 font-medium text-[var(--color-heading)]">
                <Link href={`/admin/seasons/${row.id}`} className="text-[var(--color-primary)] underline">{row.name}</Link>
              </td>
              <td className="px-3 py-3 text-xs text-[var(--color-muted-foreground)]">
                {String(row.startsAt).slice(0, 10)} → {String(row.endsAt).slice(0, 10)}
              </td>
              <td className="px-3 py-3">
                <StatusBadge status={row.status} />
              </td>
              <td className="px-3 py-3">
                {row.status !== "closed" ? (
                  <Button type="button" variant="secondary" onClick={() => void closeSeason(row.id)}>
                    Close season
                  </Button>
                ) : (
                  "—"
                )}
              </td>
            </tr>
          ))
        )}
      </Table>
    </div>
  )
}
