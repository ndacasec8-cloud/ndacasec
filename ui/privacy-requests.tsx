"use client"

import { useState, type FormEvent } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Select, Textarea } from "@/ui/field"
import { formatDateTime } from "@/ui/format"
import { StatusBadge } from "@/ui/status-badge"

type RequestRow = {
  id: string
  kind: string
  status: string
  details: string | null
  createdAt: string
}

export const PrivacyRequests = ({ initialRows }: { initialRows: RequestRow[] }) => {
  const [rows, setRows] = useState(initialRows)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")

  const reload = async () => {
    const response = await fetch("/api/privacy")
    const body = (await response.json()) as { rows?: RequestRow[] }
    setRows(
      (body.rows ?? []).map((row) => ({
        ...row,
        createdAt: typeof row.createdAt === "string" ? row.createdAt : new Date(row.createdAt).toISOString(),
      })),
    )
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setMessage("")
    const form = new FormData(event.currentTarget)
    const response = await fetch("/api/privacy", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        kind: String(form.get("kind") ?? ""),
        details: String(form.get("details") ?? ""),
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "The request could not be sent")
      return
    }
    setMessage("Request submitted.")
    await reload()
  }

  const download = async (id: string) => {
    const response = await fetch(`/api/privacy?requestId=${id}`)
    const body = (await response.json()) as { error?: string; exportPayload?: unknown }
    if (!response.ok) {
      setError(body.error ?? "The export is not ready")
      return
    }
    const blob = new Blob([JSON.stringify(body.exportPayload, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "personal-data.json"
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section id="privacy" className="mt-10 space-y-4">
      <h2 className="text-2xl font-semibold">Privacy requests</h2>
      <p className="type-help">Ask for a copy of your data, a correction, or deletion. The centre reviews each request.</p>
      {error ? <Alert tone="error">{error}</Alert> : null}
      {message ? <Alert tone="success">{message}</Alert> : null}
      <form className="grid max-w-xl gap-3" onSubmit={(event) => void submit(event)}>
        <Field id="privacy-kind" label="Request type">
          <Select id="privacy-kind" name="kind" defaultValue="export">
            <option value="export">Export my data</option>
            <option value="correction">Correct my data</option>
            <option value="deletion">Delete my data</option>
          </Select>
        </Field>
        <Field id="privacy-details" label="Details">
          <Textarea id="privacy-details" name="details" />
        </Field>
        <Button type="submit">Send request</Button>
      </form>
      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.id} className="rounded border border-[var(--color-border)] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium capitalize">{row.kind}</p>
              <StatusBadge status={row.status} />
            </div>
            <p className="type-help">{formatDateTime(row.createdAt)}</p>
            {row.kind === "export" && row.status === "fulfilled" ? (
              <Button type="button" variant="secondary" className="mt-2" onClick={() => void download(row.id)}>
                Download export
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  )
}
