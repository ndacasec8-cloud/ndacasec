"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select } from "@/ui/field"
import { ReviewActions } from "@/ui/review-actions"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

export type EmployerRow = {
  id: string
  name: string
  cacNumber: string | null
  status: string
  industry: string | null
  contactPerson: string | null
  officialEmail: string | null
  documents: { kind: string; documentId: string; filename: string }[]
}

const STATUSES = ["pending_review", "approved", "rejected", "suspended", "deactivated", "incomplete"] as const

export const EmployersManager = ({ initialRows }: { initialRows: EmployerRow[] }) => {
  const [rows, setRows] = useState<EmployerRow[]>(initialRows)
  const [query, setQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [industryFilter, setIndustryFilter] = useState("")
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const search = async (nextStatus = statusFilter) => {
    setBusy(true)
    setError("")
    const params = new URLSearchParams({ page: "1", pageSize: "50" })
    if (query.trim()) params.set("query", query.trim())
    if (nextStatus) params.set("status", nextStatus)
    if (industryFilter.trim()) params.set("industry", industryFilter.trim())
    const response = await fetch(`/api/admin/employers?${params.toString()}`)
    const body = (await response.json()) as { rows?: EmployerRow[]; error?: string }
    setBusy(false)
    if (!response.ok) {
      setError(body.error ?? "Could not load employers")
      return
    }
    setRows(body.rows ?? [])
  }

  const changeStatus = async (id: string, decision: "approved" | "suspended" | "deactivated") => {
    setError("")
    setMessage("")
    const response = await fetch(`/api/admin/employers/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        decision,
        reason: decision === "suspended" ? "Suspended by centre administrator" : decision === "deactivated" ? "Deactivated by centre administrator" : undefined,
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not update employer")
      return
    }
    setMessage(`Employer marked ${decision}.`)
    await search()
  }

  return (
    <div className="space-y-4">
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}

      <div className="grid gap-3 rounded-xl border border-gray-200 bg-white p-4 md:grid-cols-[1fr_180px_180px_auto] md:items-end">
        <Field id="emp-search" label="Search employers">
          <Input
            id="emp-search"
            placeholder="Company name or CAC number"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") void search()
            }}
          />
        </Field>
        <Field id="emp-status" label="Status">
          <Select
            id="emp-status"
            value={statusFilter}
            onChange={(event) => {
              const next = event.target.value
              setStatusFilter(next)
              void search(next)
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
        <Field id="emp-industry" label="Industry">
          <Input
            id="emp-industry"
            placeholder="Filter industry..."
            value={industryFilter}
            onChange={(event) => setIndustryFilter(event.target.value)}
          />
        </Field>
        <Button type="button" onClick={() => void search()} disabled={busy}>
          {busy ? "Searching..." : "Search"}
        </Button>
      </div>

      <Table headers={["Organisation", "CAC", "Industry", "Documents", "Status", "Actions"]}>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={6} className="px-3 py-6 text-center text-sm text-gray-500">
              No employers match your filter.
            </td>
          </tr>
        ) : (
          rows.map((row) => (
            <tr key={row.id} className="border-t border-[var(--color-border)] align-top">
              <td className="px-3 py-3">
                <p className="font-medium text-gray-900">{row.name}</p>
                <p className="text-xs text-gray-500">{row.contactPerson ?? row.officialEmail ?? ""}</p>
              </td>
              <td className="px-3 py-3 text-sm">{row.cacNumber ?? "—"}</td>
              <td className="px-3 py-3 text-sm">{row.industry ?? "—"}</td>
              <td className="px-3 py-3 text-xs">
                {row.documents.length === 0 ? (
                  <span className="text-gray-400">None uploaded</span>
                ) : (
                  <ul className="space-y-1">
                    {row.documents.map((doc) => (
                      <li key={doc.documentId}>
                        <a
                          href={`/api/files/${doc.documentId}/download`}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-[var(--color-primary)] underline"
                        >
                          {doc.kind.replaceAll("_", " ")} ({doc.filename})
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </td>
              <td className="px-3 py-3">
                <StatusBadge status={row.status} />
              </td>
              <td className="px-3 py-3">
                {row.status === "pending_review" ? (
                  <ReviewActions
                    endpoint={`/api/admin/employers/${row.id}`}
                    approveBody={{ decision: "approved" }}
                    rejectBody={{ decision: "rejected" }}
                    onDone={() => void search()}
                  />
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {row.status === "approved" ? (
                      <>
                        <Button type="button" variant="secondary" onClick={() => void changeStatus(row.id, "suspended")}>
                          Suspend
                        </Button>
                        <Button type="button" variant="secondary" onClick={() => void changeStatus(row.id, "deactivated")}>
                          Deactivate
                        </Button>
                      </>
                    ) : null}
                    {row.status === "suspended" ? (
                      <Button type="button" onClick={() => void changeStatus(row.id, "approved")}>
                        Reactivate
                      </Button>
                    ) : null}
                  </div>
                )}
              </td>
            </tr>
          ))
        )}
      </Table>
    </div>
  )
}
