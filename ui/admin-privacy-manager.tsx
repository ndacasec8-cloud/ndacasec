"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

export type PrivacyRow = {
  id: string
  accountId: string
  kind: string
  status: string
  details: string | null
  createdAt: string
}

export type DirectoryModerationRow = {
  accountId: string
  fullName: string
  department: string | null
  graduationYear: number | null
  sector: string | null
}

export const AdminPrivacyManager = ({
  initialPrivacy,
  initialDirectory,
}: {
  initialPrivacy: PrivacyRow[]
  initialDirectory: DirectoryModerationRow[]
}) => {
  const [privacy, setPrivacy] = useState(initialPrivacy)
  const [directory, setDirectory] = useState(initialDirectory)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const decidePrivacy = async (requestId: string, decision: "fulfilled" | "rejected") => {
    setError("")
    setMessage("")
    const response = await fetch("/api/privacy", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        requestId,
        decision,
        outcome: decision === "fulfilled" ? "Completed by centre administrator" : "Rejected by centre administrator",
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not update privacy request")
      return
    }
    setPrivacy((current) => current.map((row) => (row.id === requestId ? { ...row, status: decision } : row)))
    setMessage(`Privacy request ${decision}.`)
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
      setError(body.error ?? "Could not moderate directory entry")
      return
    }
    setDirectory((current) => current.filter((row) => row.accountId !== accountId))
    setMessage(hidden ? "Alumni directory entry hidden." : "Alumni directory entry restored.")
  }

  return (
    <div className="space-y-8">
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">Data-subject privacy requests</h2>
        <Table headers={["Date", "Kind", "Details", "Status", "Action"]}>
          {privacy.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-3 py-6 text-center text-sm text-gray-500">
                No privacy requests in queue.
              </td>
            </tr>
          ) : (
            privacy.map((row) => (
              <tr key={row.id} className="border-t border-[var(--color-border)]">
                <td className="px-3 py-3 text-xs text-gray-600">{row.createdAt.slice(0, 10)}</td>
                <td className="px-3 py-3 font-medium">{row.kind}</td>
                <td className="px-3 py-3 text-sm text-gray-700">{row.details ?? "—"}</td>
                <td className="px-3 py-3">
                  <StatusBadge status={row.status} />
                </td>
                <td className="px-3 py-3">
                  {row.status === "pending" || row.status === "submitted" ? (
                    <div className="flex gap-2">
                      <Button type="button" onClick={() => void decidePrivacy(row.id, "fulfilled")}>
                        Fulfil
                      </Button>
                      <Button type="button" variant="secondary" onClick={() => void decidePrivacy(row.id, "rejected")}>
                        Reject
                      </Button>
                    </div>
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
        <h2 className="text-lg font-semibold text-gray-900">Alumni directory moderation</h2>
        <Table headers={["Alumnus", "Department", "Year", "Sector", "Action"]}>
          {directory.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-3 py-6 text-center text-sm text-gray-500">
                No visible alumni directory entries.
              </td>
            </tr>
          ) : (
            directory.map((row) => (
              <tr key={row.accountId} className="border-t border-[var(--color-border)]">
                <td className="px-3 py-3 font-medium text-gray-900">{row.fullName}</td>
                <td className="px-3 py-3 text-sm">{row.department ?? "—"}</td>
                <td className="px-3 py-3 text-sm">{row.graduationYear ?? "—"}</td>
                <td className="px-3 py-3 text-sm">{row.sector ?? "—"}</td>
                <td className="px-3 py-3">
                  <Button type="button" variant="secondary" onClick={() => void toggleDirectoryEntry(row.accountId, true)}>
                    Hide entry
                  </Button>
                </td>
              </tr>
            ))
          )}
        </Table>
      </section>
    </div>
  )
}
