"use client"

import Link from "next/link"
import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Textarea } from "@/ui/field"
import { statusLabel } from "@/ui/labels"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

export type PrivacyRow = {
  id: string
  accountId: string
  fullName: string
  email: string
  kind: string
  status: string
  details: string | null
  outcome: string | null
  createdAt: string
}

export type DirectoryModerationRow = {
  accountId: string
  fullName: string
  department: string | null
  graduationYear: number | null
  sector: string | null
  hidden: boolean
}

const kindLabel = (kind: string) => {
  if (kind === "export") return "Copy of their data"
  if (kind === "correction") return "Correction"
  if (kind === "deletion") return "Deletion"
  return statusLabel(kind)
}

const openStatus = (status: string) => status === "pending" || status === "submitted"

export type ConnectionModerationRow = {
  id: string
  status: string
  requesterName: string
  addresseeName: string
  message: string | null
}

export const AdminPrivacyManager = ({
  initialPrivacy,
  initialDirectory,
  initialConnections = [],
}: {
  initialPrivacy: PrivacyRow[]
  initialDirectory: DirectoryModerationRow[]
  initialConnections?: ConnectionModerationRow[]
}) => {
  const [privacy, setPrivacy] = useState(initialPrivacy)
  const [directory, setDirectory] = useState(initialDirectory)
  const [connections, setConnections] = useState(initialConnections)
  const [reasons, setReasons] = useState<Record<string, string>>({})
  const [exports, setExports] = useState<Record<string, unknown>>({})
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const decidePrivacy = async (row: PrivacyRow, decision: "fulfilled" | "rejected") => {
    setError("")
    setMessage("")
    const outcome = (reasons[row.id] ?? "").trim()
    if (outcome.length < 3) {
      setError("Type what you did, or why you are refusing, before you decide.")
      return
    }
    const response = await fetch("/api/privacy", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ requestId: row.id, decision, outcome }),
    })
    const body = (await response.json()) as { error?: string; exportPayload?: unknown }
    if (!response.ok) {
      setError(body.error ?? "The privacy request could not be updated")
      return
    }
    setPrivacy((current) =>
      current.map((item) => (item.id === row.id ? { ...item, status: decision, outcome } : item)),
    )
    if (body.exportPayload) {
      setExports((current) => ({ ...current, [row.id]: body.exportPayload }))
    }
    setMessage(decision === "fulfilled" ? "The request is marked done and the person has been told." : "The request was refused and the person has been told.")
  }

  const downloadExport = async (row: PrivacyRow) => {
    let payload = exports[row.id]
    if (!payload) {
      const response = await fetch(`/api/privacy?requestId=${row.id}`)
      const body = (await response.json()) as { error?: string; exportPayload?: unknown }
      if (!response.ok || !body.exportPayload) {
        setError(body.error ?? "The copy could not be downloaded again")
        return
      }
      payload = body.exportPayload
      setExports((current) => ({ ...current, [row.id]: payload }))
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" })
    const href = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = href
    link.download = `privacy-export-${row.id}.json`
    link.click()
    URL.revokeObjectURL(href)
  }

  const moderateConnection = async (connectionId: string, action: "remove" | "block") => {
    setError("")
    setMessage("")
    const response = await fetch("/api/connections", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ connectionId, action }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "The connection could not be updated")
      return
    }
    setConnections((current) =>
      action === "remove"
        ? current.filter((row) => row.id !== connectionId)
        : current.map((row) => (row.id === connectionId ? { ...row, status: "blocked" } : row)),
    )
    setMessage(action === "remove" ? "The connection was removed." : "The connection was blocked.")
  }

  const toggleDirectoryEntry = async (accountId: string, hidden: boolean) => {
    setError("")
    setMessage("")
    const response = await fetch("/api/directory", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ moderateAccountId: accountId, hidden }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "The directory entry could not be updated")
      return
    }
    setDirectory((current) =>
      current.map((row) => (row.accountId === accountId ? { ...row, hidden } : row)),
    )
    setMessage(hidden ? "The directory entry is hidden." : "The directory entry is visible again.")
  }

  return (
    <div className="space-y-8">
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}

      <section className="space-y-4">
        <h2 className="text-base font-semibold text-[var(--color-heading)]">Privacy requests</h2>
        <p className="type-help">
          People ask for a copy of their data, a correction, or deletion. Record what you did. A deletion deactivates the account and signs the person out.
        </p>
        <Table headers={["Person", "Request", "Status", "Decision"]}>
          {privacy.length === 0 ? (
            <tr>
              <td colSpan={4} className="px-3 py-6 text-center type-help">
                No privacy requests.
              </td>
            </tr>
          ) : (
            privacy.map((row) => (
              <tr key={row.id} className="border-t border-[var(--color-border)] align-top">
                <td className="px-3 py-3">
                  <Link href={`/admin/users/${row.accountId}`} className="font-medium text-[var(--color-primary)] hover:underline">
                    {row.fullName}
                  </Link>
                  <p className="type-help">{row.email}</p>
                  <p className="type-help">{row.createdAt.slice(0, 10)}</p>
                </td>
                <td className="px-3 py-3 text-sm text-[var(--color-foreground)]">
                  <p className="font-medium">{kindLabel(row.kind)}</p>
                  <p>{row.details ?? "No extra details"}</p>
                  {row.outcome ? <p className="mt-1 text-[var(--color-muted-foreground)]">Recorded: {row.outcome}</p> : null}
                </td>
                <td className="px-3 py-3">
                  <StatusBadge status={row.status} />
                </td>
                <td className="px-3 py-3">
                  {openStatus(row.status) ? (
                    <div className="grid min-w-56 gap-2">
                      <Field id={`privacy-${row.id}`} label="What you did">
                        <Textarea
                          id={`privacy-${row.id}`}
                          value={reasons[row.id] ?? ""}
                          onChange={(event) => setReasons((current) => ({ ...current, [row.id]: event.target.value }))}
                        />
                      </Field>
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" onClick={() => void decidePrivacy(row, "fulfilled")}>
                          Mark done
                        </Button>
                        <Button type="button" variant="secondary" onClick={() => void decidePrivacy(row, "rejected")}>
                          Refuse
                        </Button>
                      </div>
                    </div>
                  ) : row.kind === "export" && row.status === "fulfilled" ? (
                    <Button type="button" variant="secondary" onClick={() => void downloadExport(row)}>
                      Download the copy
                    </Button>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            ))
          )}
        </Table>
      </section>

      <section className="space-y-4">
        <h2 className="text-base font-semibold text-[var(--color-heading)]">Alumni directory</h2>
        <Table headers={["Graduate", "Department", "Year", "Sector", "Visibility", "Action"]}>
          {directory.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-3 py-6 text-center type-help">
                No alumni directory entries.
              </td>
            </tr>
          ) : (
            directory.map((row) => (
              <tr key={row.accountId} className="border-t border-[var(--color-border)]">
                <td className="px-3 py-3 font-medium text-[var(--color-heading)]">{row.fullName}</td>
                <td className="px-3 py-3 text-sm">{row.department ?? "—"}</td>
                <td className="px-3 py-3 text-sm">{row.graduationYear ?? "—"}</td>
                <td className="px-3 py-3 text-sm">{row.sector ?? "—"}</td>
                <td className="px-3 py-3 text-sm">{row.hidden ? "Hidden" : "Visible"}</td>
                <td className="px-3 py-3">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => void toggleDirectoryEntry(row.accountId, !row.hidden)}
                  >
                    {row.hidden ? "Show entry" : "Hide entry"}
                  </Button>
                </td>
              </tr>
            ))
          )}
        </Table>
      </section>

      <section className="space-y-4">
        <h2 className="text-base font-semibold text-[var(--color-heading)]">Alumni connections</h2>
        <Table headers={["People", "Status", "Note", "Action"]}>
          {connections.length === 0 ? (
            <tr>
              <td colSpan={4} className="px-3 py-6 text-center type-help">
                No connection requests.
              </td>
            </tr>
          ) : (
            connections.map((row) => (
              <tr key={row.id} className="border-t border-[var(--color-border)]">
                <td className="px-3 py-3 text-sm">
                  {row.requesterName} → {row.addresseeName}
                </td>
                <td className="px-3 py-3 text-sm">{row.status}</td>
                <td className="px-3 py-3 text-sm">{row.message ?? "—"}</td>
                <td className="px-3 py-3">
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="secondary" onClick={() => void moderateConnection(row.id, "block")}>
                      Block
                    </Button>
                    <Button type="button" variant="danger" onClick={() => void moderateConnection(row.id, "remove")}>
                      Remove
                    </Button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </Table>
      </section>
    </div>
  )
}
