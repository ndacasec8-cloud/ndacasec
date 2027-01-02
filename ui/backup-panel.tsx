"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

type BackupRow = {
  id: string
  status: string
  byteSize: number | null
  error: string | null
  startedAt: string
  finishedAt: string | null
}

export const BackupPanel = ({ initialRows }: { initialRows: BackupRow[] }) => {
  const [rows, setRows] = useState(initialRows)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const run = async () => {
    setBusy(true)
    setError("")
    setMessage("")
    const response = await fetch("/api/admin/backups", { method: "POST" })
    const body = (await response.json()) as BackupRow & { error?: string; startedAt?: string; finishedAt?: string | null }
    setBusy(false)
    if (!response.ok) {
      setError(body.error ?? "The backup could not be started")
      return
    }
    setRows((current) => [
      {
        id: body.id,
        status: body.status,
        byteSize: body.byteSize ?? null,
        error: body.error ?? null,
        startedAt: body.startedAt ?? new Date().toISOString(),
        finishedAt: body.finishedAt ?? null,
      },
      ...current,
    ])
    setMessage("Backup completed.")
  }

  return (
    <div className="space-y-4">
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Button type="button" onClick={() => void run()} disabled={busy}>
        {busy ? "Backing up…" : "Run a backup now"}
      </Button>
      <Table headers={["Started", "Status", "Size", "Download"]}>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={4} className="px-4 py-6 text-center type-help">
              No backups yet.
            </td>
          </tr>
        ) : (
          rows.map((row) => (
            <tr key={row.id} className="border-t border-[var(--color-border)]">
              <td className="px-4 py-3 text-sm">{row.startedAt.slice(0, 16).replace("T", " ")}</td>
              <td className="px-4 py-3">
                <StatusBadge status={row.status} />
              </td>
              <td className="px-4 py-3 text-sm">{row.byteSize ? `${row.byteSize.toLocaleString("en-GB")} bytes` : "—"}</td>
              <td className="px-4 py-3 text-sm">
                {row.status === "completed" ? (
                  <a className="font-semibold text-[var(--color-primary)] underline" href={`/api/admin/backups/${row.id}/content`}>
                    Download
                  </a>
                ) : (
                  row.error ?? "—"
                )}
              </td>
            </tr>
          ))
        )}
      </Table>
    </div>
  )
}
