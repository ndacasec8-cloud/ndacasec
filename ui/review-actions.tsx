"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Input } from "@/ui/field"

export const ReviewActions = ({
  endpoint,
  approveLabel = "Approve",
  rejectLabel = "Reject",
  approveBody,
  rejectBody,
  allowCustomReason = true,
  onDone,
}: {
  endpoint: string
  approveLabel?: string
  rejectLabel?: string
  approveBody: Record<string, unknown>
  rejectBody: Record<string, unknown>
  allowCustomReason?: boolean
  onDone?: () => void
}) => {
  const [reason, setReason] = useState(typeof rejectBody.reason === "string" ? rejectBody.reason : "")
  const [showReject, setShowReject] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const send = async (body: Record<string, unknown>, done: string) => {
    setError("")
    setMessage("")
    setBusy(true)
    const response = await fetch(endpoint, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    })
    const payload = (await response.json()) as { error?: string }
    setBusy(false)
    if (!response.ok) {
      setError(payload.error ?? "Decision could not be saved")
      return
    }
    setMessage(done)
    setShowReject(false)
    onDone?.()
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" disabled={busy} onClick={() => void send(approveBody, "Approved.")}>
          {approveLabel}
        </Button>
        {allowCustomReason ? (
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={() => setShowReject((open) => !open)}
          >
            {rejectLabel}
          </Button>
        ) : (
          <Button type="button" variant="secondary" disabled={busy} onClick={() => void send(rejectBody, "Rejected.")}>
            {rejectLabel}
          </Button>
        )}
      </div>
      {showReject ? (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 p-2">
          <Input
            aria-label="Rejection reason"
            placeholder="Enter reason for rejection..."
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            className="min-w-[220px] flex-1"
          />
          <Button
            type="button"
            variant="secondary"
            disabled={busy || !reason.trim()}
            onClick={() => void send({ ...rejectBody, reason: reason.trim() }, "Rejected.")}
          >
            Confirm reject
          </Button>
        </div>
      ) : null}
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
    </div>
  )
}
