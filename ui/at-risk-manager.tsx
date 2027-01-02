"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select } from "@/ui/field"
import { Table } from "@/ui/table"

export type AtRiskFlagRow = {
  id: string
  subjectAccountId: string
  fullName: string
  reasonCategory: string
  source: string
  note: string | null
}

export const AtRiskManager = ({ initialFlags }: { initialFlags: AtRiskFlagRow[] }) => {
  const [flags, setFlags] = useState(initialFlags)
  const [studentQuery, setStudentQuery] = useState("")
  const [matches, setMatches] = useState<{ id: string; fullName: string; email: string }[]>([])
  const [subjectAccountId, setSubjectAccountId] = useState("")
  const [reasonCategory, setReasonCategory] = useState<"empty_profile" | "no_applications" | "missed_appointments" | "staff_judgement">("staff_judgement")
  const [note, setNote] = useState("")
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const reload = async () => {
    const response = await fetch("/api/at-risk")
    const body = (await response.json()) as { rows?: AtRiskFlagRow[] }
    if (response.ok) setFlags(body.rows ?? [])
  }

  const searchStudent = async () => {
    const response = await fetch(`/api/admin/users?role=student&query=${encodeURIComponent(studentQuery.trim())}&pageSize=5`)
    const body = (await response.json()) as { rows?: { id: string; fullName: string; email: string }[] }
    if (response.ok) setMatches(body.rows ?? [])
  }

  const setFlag = async (action: "flag" | "clear", targetId = subjectAccountId, reason = reasonCategory) => {
    setError("")
    setMessage("")
    const response = await fetch("/api/at-risk", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action,
        subjectAccountId: targetId,
        reasonCategory: reason,
        note: note.trim() || undefined,
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not update at-risk flag")
      return
    }
    setMessage(action === "clear" ? "At-risk flag cleared." : "Student flagged as at-risk.")
    setNote("")
    await reload()
  }

  const runScan = async () => {
    setError("")
    setMessage("")
    const response = await fetch("/api/at-risk", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "scan" }),
    })
    const body = (await response.json()) as { raised?: number; error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not run scan")
      return
    }
    setMessage(`Automatic scan complete (${body.raised ?? 0} flags raised).`)
    await reload()
  }

  return (
    <div className="space-y-6">
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-[var(--color-heading)]">At-risk students</h2>
        <Button type="button" variant="secondary" onClick={() => void runScan()}>
          Run automatic scan
        </Button>
      </div>

      <Table headers={["Student", "Reason", "Source", "Note", "Action"]}>
        {flags.length === 0 ? (
          <tr>
            <td colSpan={5} className="px-3 py-6 text-center type-help">
              No active at-risk flags.
            </td>
          </tr>
        ) : (
          flags.map((flag) => (
            <tr key={flag.id} className="border-t border-[var(--color-border)]">
              <td className="px-3 py-3 font-medium text-[var(--color-heading)]">{flag.fullName}</td>
              <td className="px-3 py-3 text-sm">{flag.reasonCategory.replaceAll("_", " ")}</td>
              <td className="px-3 py-3 text-sm">{flag.source}</td>
              <td className="px-3 py-3 text-xs text-[var(--color-muted-foreground)]">{flag.note ?? "—"}</td>
              <td className="px-3 py-3">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() =>
                    void setFlag(
                      "clear",
                      flag.subjectAccountId,
                      flag.reasonCategory as "empty_profile" | "no_applications" | "missed_appointments" | "staff_judgement",
                    )
                  }
                >
                  Clear flag
                </Button>
              </td>
            </tr>
          ))
        )}
      </Table>

      <section className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4">
        <h3 className="text-base font-semibold text-[var(--color-heading)]">Flag a student</h3>
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-[220px] flex-1">
            <Field id="risk-search" label="Find student by name or email">
              <Input id="risk-search" value={studentQuery} onChange={(e) => setStudentQuery(e.target.value)} />
            </Field>
          </div>
          <Button type="button" variant="secondary" onClick={() => void searchStudent()}>
            Find
          </Button>
        </div>
        {matches.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {matches.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                  subjectAccountId === m.id ? "border-[var(--color-primary)] bg-emerald-50 text-emerald-900" : "border-[var(--color-border)] bg-[var(--color-muted)]"
                }`}
                onClick={() => setSubjectAccountId(m.id)}
              >
                {m.fullName} ({m.email})
              </button>
            ))}
          </div>
        ) : null}
        <div className="grid gap-3 md:grid-cols-2">
          <Field id="risk-reason" label="Reason category">
            <Select
              id="risk-reason"
              value={reasonCategory}
              onChange={(e) => setReasonCategory(e.target.value as typeof reasonCategory)}
            >
              <option value="staff_judgement">Staff judgement</option>
              <option value="empty_profile">Empty profile</option>
              <option value="no_applications">No applications</option>
              <option value="missed_appointments">Missed appointments</option>
            </Select>
          </Field>
          <Field id="risk-note" label="Note (optional)">
            <Input id="risk-note" value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </div>
        <Button type="button" disabled={!subjectAccountId} onClick={() => void setFlag("flag")}>
          Flag student
        </Button>
      </section>
    </div>
  )
}
