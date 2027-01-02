"use client"

import Link from "next/link"
import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select } from "@/ui/field"
import { applicationStatusLabel } from "@/ui/labels"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

export type AdminApplicationRow = {
  id: string
  opportunityId: string
  fullName: string
  title: string
  status: string
  submittedAt: string
}

const STATUSES = [
  "submitted",
  "under_review",
  "shortlisted",
  "interview_scheduled",
  "selected",
  "rejected",
  "withdrawn",
] as const

export const AdminApplicationsManager = ({
  initialRows,
  statusLabels = {},
}: {
  initialRows: AdminApplicationRow[]
  statusLabels?: Record<string, string>
}) => {
  const [rows, setRows] = useState(initialRows)
  const [statusFilter, setStatusFilter] = useState("")
  const [search, setSearch] = useState("")
  const [activeId, setActiveId] = useState<string | null>(null)
  const [note, setNote] = useState("")
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const reload = async (nextStatus = statusFilter) => {
    const params = new URLSearchParams()
    if (nextStatus) params.set("status", nextStatus)
    const response = await fetch(`/api/admin/applications?${params.toString()}`)
    const body = (await response.json()) as { rows?: AdminApplicationRow[] }
    if (response.ok) setRows(body.rows ?? [])
  }

  const saveCentreNote = async (applicationId: string) => {
    setError("")
    setMessage("")
    if (!note.trim()) {
      setError("Enter a centre note first.")
      return
    }
    const response = await fetch(`/api/admin/applications/${applicationId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "centre_note", note: note.trim() }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not save note")
      return
    }
    setMessage("Centre oversight note recorded.")
    setNote("")
    setActiveId(null)
  }

  const pauseListing = async (applicationId: string, opportunityId: string) => {
    setError("")
    setMessage("")
    const response = await fetch(`/api/admin/applications/${applicationId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "pause_listing",
        opportunityId,
        reason: "Paused during application oversight review",
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not pause listing")
      return
    }
    setMessage("Opportunity listing paused for review.")
  }

  const filtered = rows.filter((row) => {
    if (!search.trim()) return true
    const term = search.trim().toLowerCase()
    return row.fullName.toLowerCase().includes(term) || row.title.toLowerCase().includes(term)
  })

  return (
    <div className="space-y-4">
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}

      <div className="grid gap-3 rounded-xl border border-gray-200 bg-white p-4 md:grid-cols-[1fr_220px]">
        <Field id="app-search" label="Filter by applicant or opportunity">
          <Input
            id="app-search"
            placeholder="Search name or title..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </Field>
        <Field id="app-status" label="Status">
          <Select
            id="app-status"
            value={statusFilter}
            onChange={(event) => {
              const next = event.target.value
              setStatusFilter(next)
              void reload(next)
            }}
          >
            <option value="">All statuses</option>
            {STATUSES.map((item) => (
              <option key={item} value={item}>
                {applicationStatusLabel(item, statusLabels)}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Table headers={["Applicant", "Opportunity", "Status", "Submitted", "Oversight"]}>
        {filtered.length === 0 ? (
          <tr>
            <td colSpan={5} className="px-3 py-6 text-center text-sm text-gray-500">
              No applications match your filter.
            </td>
          </tr>
        ) : (
          filtered.map((row) => (
            <tr key={row.id} className="border-t border-[var(--color-border)] align-top">
              <td className="px-3 py-3">
                <Link href={`/applications/${row.id}`} className="font-medium text-[var(--color-primary)] underline">
                  {row.fullName}
                </Link>
              </td>
              <td className="px-3 py-3">{row.title}</td>
              <td className="px-3 py-3">
                <StatusBadge status={row.status} label={applicationStatusLabel(row.status, statusLabels)} />
              </td>
              <td className="px-3 py-3 text-xs text-gray-600">{row.submittedAt.slice(0, 10)}</td>
              <td className="px-3 py-3">
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setActiveId(activeId === row.id ? null : row.id)}
                    >
                      Centre note
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => void pauseListing(row.id, row.opportunityId)}
                    >
                      Pause listing
                    </Button>
                  </div>
                  {activeId === row.id ? (
                    <div className="flex gap-2">
                      <Input
                        aria-label="Centre note"
                        placeholder="Add internal oversight note..."
                        value={note}
                        onChange={(event) => setNote(event.target.value)}
                      />
                      <Button type="button" onClick={() => void saveCentreNote(row.id)}>
                        Save
                      </Button>
                    </div>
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
