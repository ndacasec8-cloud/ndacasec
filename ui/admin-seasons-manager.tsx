"use client"

import Link from "next/link"
import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input } from "@/ui/field"
import { EligibilityFields } from "@/ui/eligibility-fields"
import type { FacultyConfig } from "@/school/campus"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

export type SeasonEligibility = {
  faculties?: string[]
  departments?: string[]
  levels?: string[]
  minCgpa?: number
  graduationYear?: number
  roles?: string[]
}

export type SeasonRow = {
  id: string
  name: string
  status: string
  startsAt: string
  endsAt: string
  eligibility?: SeasonEligibility | Record<string, unknown>
  organisationIds?: string[]
}

const splitList = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)

const joinList = (value: unknown) =>
  Array.isArray(value) ? value.map((item) => String(item)).join(", ") : ""

const dateValue = (value: string) => String(value).slice(0, 10)

const stringList = (value: unknown) =>
  Array.isArray(value) ? value.map((item) => String(item)).filter(Boolean) : []

const eligibilityPayload = (input: {
  faculties: string[]
  departments: string[]
  levels: string
  minCgpa: string
  graduationYear: string
  roles: string[]
}) => ({
  ...(input.faculties.length ? { faculties: input.faculties } : {}),
  ...(input.departments.length ? { departments: input.departments } : {}),
  ...(splitList(input.levels).length ? { levels: splitList(input.levels) } : {}),
  ...(input.minCgpa ? { minCgpa: Number(input.minCgpa) } : {}),
  ...(input.graduationYear ? { graduationYear: Number(input.graduationYear) } : {}),
  ...(input.roles.length ? { roles: input.roles } : {}),
})

export const AdminSeasonsManager = ({
  initialRows,
  employers,
  faculties,
}: {
  initialRows: SeasonRow[]
  employers: { id: string; name: string }[]
  faculties: FacultyConfig[]
}) => {
  const [rows, setRows] = useState(initialRows)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState("")
  const [startsAt, setStartsAt] = useState("")
  const [endsAt, setEndsAt] = useState("")
  const [eligibleFaculties, setEligibleFaculties] = useState<string[]>([])
  const [departments, setDepartments] = useState<string[]>([])
  const [levels, setLevels] = useState("")
  const [minCgpa, setMinCgpa] = useState("")
  const [graduationYear, setGraduationYear] = useState("")
  const [roles, setRoles] = useState<string[]>(["student"])
  const [organisationIds, setOrganisationIds] = useState<string[]>([])
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const resetForm = () => {
    setEditingId(null)
    setName("")
    setStartsAt("")
    setEndsAt("")
    setEligibleFaculties([])
    setDepartments([])
    setLevels("")
    setMinCgpa("")
    setGraduationYear("")
    setRoles(["student"])
    setOrganisationIds([])
  }

  const loadRow = (row: SeasonRow) => {
    const eligibility = (row.eligibility ?? {}) as SeasonEligibility
    setEditingId(row.id)
    setName(row.name)
    setStartsAt(dateValue(row.startsAt))
    setEndsAt(dateValue(row.endsAt))
    setEligibleFaculties(stringList(eligibility.faculties))
    setDepartments(stringList(eligibility.departments))
    setLevels(joinList(eligibility.levels))
    setMinCgpa(eligibility.minCgpa != null ? String(eligibility.minCgpa) : "")
    setGraduationYear(eligibility.graduationYear != null ? String(eligibility.graduationYear) : "")
    setRoles(eligibility.roles?.length ? eligibility.roles : ["student"])
    setOrganisationIds(row.organisationIds ?? [])
    setError("")
    setMessage("")
  }

  const payload = () => ({
    name,
    startsAt: startsAt ? new Date(startsAt).toISOString() : new Date().toISOString(),
    endsAt: endsAt ? new Date(endsAt).toISOString() : new Date(Date.now() + 30 * 86400000).toISOString(),
    organisationIds,
    eligibility: eligibilityPayload({
      faculties: eligibleFaculties,
      departments,
      levels,
      minCgpa,
      graduationYear,
      roles,
    }),
  })

  const create = async () => {
    setError("")
    setMessage("")
    const response = await fetch("/api/seasons", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload()),
    })
    const body = (await response.json()) as SeasonRow & { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not create trainee season")
      return
    }
    setRows((current) => [
      {
        ...body,
        startsAt: body.startsAt,
        endsAt: body.endsAt,
        eligibility: payload().eligibility,
        organisationIds,
      },
      ...current,
    ])
    resetForm()
    setMessage("Trainee season created.")
  }

  const save = async () => {
    if (!editingId) return
    setError("")
    setMessage("")
    const next = payload()
    const response = await fetch(`/api/seasons/${editingId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "update", ...next }),
    })
    const body = (await response.json()) as SeasonRow & { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not save trainee season")
      return
    }
    setRows((current) =>
      current.map((row) =>
        row.id === editingId
          ? {
              ...row,
              name: body.name ?? next.name,
              startsAt: body.startsAt ?? next.startsAt,
              endsAt: body.endsAt ?? next.endsAt,
              status: body.status ?? row.status,
              eligibility: next.eligibility,
              organisationIds: next.organisationIds,
            }
          : row,
      ),
    )
    resetForm()
    setMessage("Trainee season saved.")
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
        <h2 className="text-base font-semibold text-[var(--color-heading)]">
          {editingId ? "Edit graduate-trainee season" : "Create graduate-trainee season"}
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          <Field id="season-name" label="Season name" required hint="Give this season a name applicants will recognise.">
            <Input
              id="season-name"
              placeholder="e.g. 2027 Bank & Telco Trainee"
              value={name}
              required
              aria-required="true"
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field id="season-start" label="Opens on" required hint="The first day this season accepts applications.">
            <Input
              id="season-start"
              type="date"
              value={startsAt}
              required
              aria-required="true"
              onChange={(e) => setStartsAt(e.target.value)}
            />
          </Field>
          <Field id="season-end" label="Closes on" required hint="Must be after the opening date.">
            <Input
              id="season-end"
              type="date"
              value={endsAt}
              required
              aria-required="true"
              onChange={(e) => setEndsAt(e.target.value)}
            />
          </Field>
          <div className="md:col-span-3">
            <EligibilityFields
              faculties={faculties}
              selectedFaculties={eligibleFaculties}
              selectedDepartments={departments}
              onFacultiesChange={setEligibleFaculties}
              onDepartmentsChange={setDepartments}
            />
          </div>
          <Field id="season-levels" label="Eligible levels (comma-separated)" hint="Optional. Leave blank to include every level.">
            <Input id="season-levels" placeholder="Optional" value={levels} onChange={(e) => setLevels(e.target.value)} />
          </Field>
          <Field id="season-cgpa" label="Minimum CGPA" hint="Optional.">
            <Input id="season-cgpa" type="number" step="0.1" placeholder="Optional" value={minCgpa} onChange={(e) => setMinCgpa(e.target.value)} />
          </Field>
          <Field id="season-year" label="Graduation year" hint="Optional. Limit this season to one graduating class.">
            <Input id="season-year" type="number" placeholder="Optional" value={graduationYear} onChange={(e) => setGraduationYear(e.target.value)} />
          </Field>
        </div>
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-[var(--color-heading)]">Who can apply</legend>
          <p className="type-help">Choose whether students, graduates, or both can apply.</p>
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
          <p className="type-help">Tick the employers that may attach trainee places to this season.</p>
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
        <div className="flex flex-wrap gap-3">
          <Button type="button" onClick={() => void (editingId ? save() : create())}>
            {editingId ? "Save season" : "Create season"}
          </Button>
          {editingId ? (
            <Button type="button" variant="secondary" onClick={resetForm}>
              Cancel edit
            </Button>
          ) : null}
        </div>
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
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="secondary" onClick={() => loadRow(row)}>
                    Edit
                  </Button>
                  {row.status !== "closed" ? (
                    <Button type="button" variant="secondary" onClick={() => void closeSeason(row.id)}>
                      Close season
                    </Button>
                  ) : null}
                </div>
              </td>
            </tr>
          ))
        )}
      </Table>
    </div>
  )
}
