"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Input } from "@/ui/field"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

export type ClinicRow = {
  id: string
  status: string
  note: string | null
  reviewComments: string | null
  documentId: string | null
  createdAt: string
}

export const ClinicReviewQueue = ({ initialRows }: { initialRows: ClinicRow[] }) => {
  const [rows, setRows] = useState(initialRows)
  const [comments, setComments] = useState<Record<string, string>>({})
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const act = async (id: string, action: "claim" | "needs_revision" | "accepted") => {
    setError("")
    setMessage("")
    const response = await fetch(`/api/clinic/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action,
        comments: comments[id] ?? "",
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not update CV clinic submission")
      return
    }
    const nextStatus = action === "claim" ? "in_review" : action
    setRows((current) =>
      current.map((row) =>
        row.id === id ? { ...row, status: nextStatus, reviewComments: comments[id] ?? row.reviewComments } : row,
      ),
    )
    setMessage(`Submission updated (${nextStatus.replaceAll("_", " ")}).`)
  }

  return (
    <div className="space-y-4">
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}

      <Table headers={["Submitted", "CV File", "Student note", "Status", "Review"]}>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={5} className="px-3 py-6 text-center text-sm text-gray-500">
              No CV clinic submissions in queue.
            </td>
          </tr>
        ) : (
          rows.map((row) => (
            <tr key={row.id} className="border-t border-[var(--color-border)] align-top">
              <td className="px-3 py-3 text-xs text-gray-600">{row.createdAt.slice(0, 10)}</td>
              <td className="px-3 py-3 text-sm">
                {row.documentId ? (
                  <a
                    href={`/api/files/${row.documentId}/download`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[var(--color-primary)] underline"
                  >
                    Download CV
                  </a>
                ) : (
                  "Generated CV"
                )}
              </td>
              <td className="px-3 py-3 text-sm text-gray-700">{row.note ?? "—"}</td>
              <td className="px-3 py-3">
                <StatusBadge status={row.status} />
              </td>
              <td className="px-3 py-3">
                <div className="space-y-2">
                  <Input
                    aria-label="Review comments"
                    placeholder="Enter review comments..."
                    value={comments[row.id] ?? row.reviewComments ?? ""}
                    onChange={(e) => setComments((c) => ({ ...c, [row.id]: e.target.value }))}
                  />
                  <div className="flex flex-wrap gap-2">
                    {row.status === "submitted" ? (
                      <Button type="button" variant="secondary" onClick={() => void act(row.id, "claim")}>
                        Claim
                      </Button>
                    ) : null}
                    <Button type="button" variant="secondary" onClick={() => void act(row.id, "needs_revision")}>
                      Needs revision
                    </Button>
                    <Button type="button" onClick={() => void act(row.id, "accepted")}>
                      Accept
                    </Button>
                  </div>
                </div>
              </td>
            </tr>
          ))
        )}
      </Table>
    </div>
  )
}
