"use client"

import { useState } from "react"
import { Button } from "@/ui/button"
import { DocumentLinks } from "@/ui/document-links"
import { Field, Input, Select } from "@/ui/field"
import { SiwesStaffActions } from "@/ui/siwes-forms"
import { academicSummary } from "@/ui/academic-summary"
import { StatusBadge } from "@/ui/status-badge"

export type SiwesRow = {
  id: string
  fullName: string
  organisationName: string
  faculty?: string | null
  department: string | null
  programme?: string | null
  level?: string | null
  graduationYear?: number | null
  academicStatus?: string | null
  sessionLabel: string | null
  status: string
  remarks?: string | null
  files?: { documentId: string; kind: string; filename: string }[]
}

const SIWES_STATUSES = [
  "requested",
  "request_approved",
  "placement_submitted",
  "placement_confirmed",
  "in_progress",
  "midpoint_done",
  "final_submitted",
  "evaluated",
  "completed",
  "rejected",
] as const

export const AdminSiwesManager = ({
  initialRows,
  departments: _departments,
  hideFilters = false,
}: {
  initialRows: SiwesRow[]
  departments: string[]
  hideFilters?: boolean
}) => {
  const rowsKey = JSON.stringify(initialRows.map((row) => row.id))
  const [rows, setRows] = useState(initialRows)
  const [syncedKey, setSyncedKey] = useState(rowsKey)
  const [department, setDepartment] = useState("")
  const [status, setStatus] = useState("")
  const [session, setSession] = useState("")
  const [busy, setBusy] = useState(false)
  if (syncedKey !== rowsKey) {
    setSyncedKey(rowsKey)
    setRows(initialRows)
  }

  const filter = async (nextDept = department, nextStatus = status) => {
    setBusy(true)
    const params = new URLSearchParams()
    if (nextDept) params.set("department", nextDept)
    if (nextStatus) params.set("status", nextStatus)
    if (session.trim()) params.set("session", session.trim())
    const response = await fetch(`/api/siwes?${params.toString()}`)
    const body = (await response.json()) as { rows?: SiwesRow[] }
    setBusy(false)
    if (response.ok) setRows(body.rows ?? [])
  }

  return (
    <div className="space-y-4">
      {hideFilters ? null : (
        <div className="grid gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end">
          <Field id="siwes-dept" label="Department">
            <Select
              id="siwes-dept"
              value={department}
              onChange={(event) => {
                const next = event.target.value
                setDepartment(next)
                void filter(next, status)
              }}
            >
              <option value="">All departments</option>
              {_departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="siwes-status" label="Status">
            <Select
              id="siwes-status"
              value={status}
              onChange={(event) => {
                const next = event.target.value
                setStatus(next)
                void filter(department, next)
              }}
            >
              <option value="">All statuses</option>
              {SIWES_STATUSES.map((item) => (
                <option key={item} value={item}>
                  {item.replaceAll("_", " ")}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="siwes-session" label="Session">
            <Input
              id="siwes-session"
              placeholder="e.g. 2026/2027"
              value={session}
              onChange={(event) => setSession(event.target.value)}
            />
          </Field>
          <Button type="button" onClick={() => void filter()} disabled={busy}>
            {busy ? "Filtering..." : "Filter"}
          </Button>
        </div>
      )}

      {rows.length === 0 ? (
        <p className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 text-center type-help">
          No industrial training records match your filter.
        </p>
      ) : (
        <ul className="space-y-4">
          {rows.map((row) => (
            <li key={row.id} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium text-[var(--color-heading)]">
                  <a href={`/admin/siwes/${row.id}`} className="text-[var(--color-primary)] underline">
                    {row.fullName}
                  </a>
                  {" · "}
                  {row.organisationName}
                </p>
                <StatusBadge status={row.status} />
              </div>
              <p className="mb-3 type-help">
                {academicSummary(row)} {row.sessionLabel ? `· Session ${row.sessionLabel}` : ""}
              </p>
              {row.remarks ? <p className="mb-3 text-sm text-[var(--color-foreground)]">Remarks: {row.remarks}</p> : null}
              {row.files && row.files.length > 0 ? (
                <div className="mb-3">
                  <DocumentLinks
                    files={row.files}
                    labels={{ request: "Request form", placement: "Placement document", report: "Final report" }}
                  />
                </div>
              ) : (
                <p className="mb-3 type-help">No placement files uploaded yet.</p>
              )}
              <SiwesStaffActions placementId={row.id} status={row.status} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
