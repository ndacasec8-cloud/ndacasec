"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input } from "@/ui/field"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

export type ClinicRow = {
  id: string
  fullName: string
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
    const comment = (comments[id] ?? "").trim()
    if (action !== "claim" && comment.length < 3) {
      setError("Write a comment before you accept the CV or ask for a revision.")
      return
    }
    const response = await fetch(`/api/clinic/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action,
        comment,
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "The CV clinic submission could not be updated")
      return
    }
    const nextStatus = action === "claim" ? "claimed" : action
    setRows((current) =>
      current.map((row) =>
        row.id === id ? { ...row, status: nextStatus, reviewComments: comment || row.reviewComments } : row,
      ),
    )
    setMessage(action === "claim" ? "You have claimed this CV." : action === "accepted" ? "The CV was accepted and the student was told." : "The student was asked to revise the CV.")
  }

  return (
    <div className="space-y-4">
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}

      <Table headers={["Student", "CV", "Note", "Status", "Review"]}>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={5} className="px-3 py-6 text-center type-help">
              No CVs are waiting for review.
            </td>
          </tr>
        ) : (
          rows.map((row) => (
            <tr key={row.id} className="border-t border-[var(--color-border)] align-top">
              <td className="px-3 py-3 text-sm">
                <p className="font-medium text-[var(--color-heading)]">{row.fullName}</p>
                <p className="text-xs text-[var(--color-muted-foreground)]">{row.createdAt.slice(0, 10)}</p>
              </td>
              <td className="px-3 py-3 text-sm">
                {row.documentId ? (
                  <a
                    href={`/api/files/${row.documentId}/content`}
                    className="font-medium text-[var(--color-primary)] underline"
                  >
                    Download CV
                  </a>
                ) : (
                  "Generated CV, not exported yet"
                )}
              </td>
              <td className="px-3 py-3 type-help">{row.note ?? "—"}</td>
              <td className="px-3 py-3">
                <StatusBadge status={row.status} />
              </td>
              <td className="px-3 py-3">
                <div className="space-y-2">
                  <Field id={`clinic-${row.id}`} label="Comment">
                    <Input
                      id={`clinic-${row.id}`}
                      placeholder="Required before accept or revision"
                      value={comments[row.id] ?? row.reviewComments ?? ""}
                      onChange={(event) => setComments((current) => ({ ...current, [row.id]: event.target.value }))}
                    />
                  </Field>
                  <div className="flex flex-wrap gap-2">
                    {row.status === "submitted" || row.status === "needs_revision" ? (
                      <Button type="button" variant="secondary" onClick={() => void act(row.id, "claim")}>
                        Claim
                      </Button>
                    ) : null}
                    {row.status === "claimed" ? (
                      <>
                        <Button type="button" variant="secondary" onClick={() => void act(row.id, "needs_revision")}>
                          Needs revision
                        </Button>
                        <Button type="button" onClick={() => void act(row.id, "accepted")}>
                          Accept
                        </Button>
                      </>
                    ) : null}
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
