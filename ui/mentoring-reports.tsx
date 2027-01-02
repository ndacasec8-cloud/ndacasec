"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Textarea } from "@/ui/field"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

export type MentoringReportRow = {
  id: string
  reason: string
  status: string
  createdAt: string
  reporterName: string
  reporterEmail: string
  about: string
}

export const MentoringReports = ({ initialRows }: { initialRows: MentoringReportRow[] }) => {
  const [rows, setRows] = useState(initialRows)
  const [reasons, setReasons] = useState<Record<string, string>>({})
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")

  const closeReport = async (id: string) => {
    setError("")
    setMessage("")
    const outcome = (reasons[id] ?? "").trim()
    if (outcome.length < 3) {
      setError("Say what you did before you close the report.")
      return
    }
    const response = await fetch("/api/admin/mentoring", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ reportId: id, outcome }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "The report could not be closed")
      return
    }
    setRows((current) => current.map((row) => (row.id === id ? { ...row, status: "closed" } : row)))
    setMessage("The report is closed and the decision is in the audit trail.")
  }

  return (
    <div className="space-y-4">
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Table headers={["Reporter", "About", "What they reported", "Status", "Close"]}>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={5} className="px-3 py-6 text-center text-sm text-gray-500">No mentoring reports.</td>
          </tr>
        ) : (
          rows.map((row) => (
            <tr key={row.id} className="border-t border-[var(--color-border)] align-top">
              <td className="px-3 py-3 text-sm">
                <p className="font-medium">{row.reporterName}</p>
                <p className="text-gray-600">{row.reporterEmail}</p>
              </td>
              <td className="px-3 py-3 text-sm">{row.about}</td>
              <td className="px-3 py-3 text-sm">{row.reason}</td>
              <td className="px-3 py-3"><StatusBadge status={row.status} /></td>
              <td className="px-3 py-3">
                {row.status === "open" ? (
                  <div className="grid min-w-56 gap-2">
                    <Field id={`report-${row.id}`} label="What you did">
                      <Textarea
                        id={`report-${row.id}`}
                        value={reasons[row.id] ?? ""}
                        onChange={(event) => setReasons((current) => ({ ...current, [row.id]: event.target.value }))}
                      />
                    </Field>
                    <Button type="button" onClick={() => void closeReport(row.id)}>Close report</Button>
                  </div>
                ) : (
                  <p className="text-sm text-gray-600">Closed</p>
                )}
              </td>
            </tr>
          ))
        )}
      </Table>
    </div>
  )
}
