"use client"

import { useState } from "react"
import { Button } from "@/ui/button"
import { Field, Input } from "@/ui/field"
import { Table } from "@/ui/table"

export type AuditRow = {
  id: string
  occurredAt: string
  actorName: string | null
  actorEmail: string | null
  actorAccountId: string | null
  action: string
  entityType: string
  entityId: string | null
  previousValue: unknown
  newValue: unknown
  metadata: unknown
}

const formatChange = (value: unknown): string => {
  if (value === null || value === undefined) return "—"
  if (typeof value === "string") return value
  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`)
      .join(", ")
  }
  return String(value)
}

export const AuditViewer = ({ initialRows }: { initialRows: AuditRow[] }) => {
  const [rows, setRows] = useState<AuditRow[]>(initialRows)
  const [query, setQuery] = useState("")
  const [action, setAction] = useState("")
  const [offset, setOffset] = useState(0)
  const [busy, setBusy] = useState(false)

  const load = async (nextOffset = 0) => {
    setBusy(true)
    const params = new URLSearchParams({ limit: "50", offset: String(nextOffset) })
    if (query.trim()) params.set("query", query.trim())
    if (action.trim()) params.set("action", action.trim())
    const response = await fetch(`/api/admin/audit?${params.toString()}`)
    const body = (await response.json()) as { rows?: AuditRow[] }
    setBusy(false)
    setRows(body.rows ?? [])
    setOffset(nextOffset)
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-xl border border-gray-200 bg-white p-4 md:grid-cols-[1fr_240px_auto] md:items-end">
        <Field id="audit-query" label="Search actor or entity">
          <Input
            id="audit-query"
            placeholder="Name, email, entity, or ID..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") void load(0)
            }}
          />
        </Field>
        <Field id="audit-action" label="Filter by action">
          <Input
            id="audit-action"
            placeholder="e.g. auth., account., employer."
            value={action}
            onChange={(event) => setAction(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") void load(0)
            }}
          />
        </Field>
        <Button type="button" onClick={() => void load(0)} disabled={busy}>
          {busy ? "Loading..." : "Filter"}
        </Button>
      </div>

      <Table headers={["Time", "Actor", "Action", "Entity", "Before → After"]}>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={5} className="px-3 py-6 text-center text-sm text-gray-500">
              No audit records match your filter.
            </td>
          </tr>
        ) : (
          rows.map((row) => {
            const metaEmail =
              row.metadata && typeof row.metadata === "object" && "email" in row.metadata
                ? String((row.metadata as { email?: unknown }).email ?? "")
                : ""
            const actorLabel = row.actorName
              ? `${row.actorName}${row.actorEmail ? ` (${row.actorEmail})` : ""}`
              : metaEmail || (row.actorAccountId ? `Account ${row.actorAccountId.slice(0, 8)}…` : "System")
            const before = formatChange(row.previousValue)
            const after = formatChange(row.newValue)
            return (
              <tr key={row.id} className="border-t border-[var(--color-border)] align-top">
                <td className="whitespace-nowrap px-3 py-3 text-xs text-gray-600">
                  {row.occurredAt.slice(0, 19).replace("T", " ")}
                </td>
                <td className="px-3 py-3 text-sm text-gray-900">{actorLabel}</td>
                <td className="px-3 py-3 font-mono text-xs text-gray-800">{row.action}</td>
                <td className="px-3 py-3 text-xs text-gray-600">
                  {row.entityType}
                  {row.entityId ? ` · ${row.entityId}` : ""}
                </td>
                <td className="px-3 py-3 text-xs text-gray-700">
                  {before === "—" && after === "—" ? (
                    "—"
                  ) : (
                    <span>
                      <span className="text-gray-500">{before}</span> →{" "}
                      <span className="font-medium text-gray-900">{after}</span>
                    </span>
                  )}
                </td>
              </tr>
            )
          })
        )}
      </Table>

      <div className="flex items-center justify-between text-sm text-gray-600">
        <span>Showing records {offset + 1}–{offset + rows.length}</span>
        <div className="flex gap-2">
          <Button type="button" variant="secondary" disabled={offset === 0 || busy} onClick={() => void load(Math.max(0, offset - 50))}>
            Previous
          </Button>
          <Button type="button" variant="secondary" disabled={rows.length < 50 || busy} onClick={() => void load(offset + 50)}>
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}
