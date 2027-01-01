"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"

export const ReviewActions = ({
  endpoint,
  approveLabel = "Approve",
  rejectLabel = "Reject",
  approveBody,
  rejectBody,
}: {
  endpoint: string
  approveLabel?: string
  rejectLabel?: string
  approveBody: Record<string, unknown>
  rejectBody: Record<string, unknown>
}) => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const send = async (body: Record<string, unknown>, done: string) => {
    setError("")
    setMessage("")
    const response = await fetch(endpoint, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    })
    const payload = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(payload.error ?? "Decision could not be saved")
      return
    }
    setMessage(done)
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" onClick={() => void send(approveBody, "Approved.")}>
        {approveLabel}
      </Button>
      <Button type="button" variant="secondary" onClick={() => void send(rejectBody, "Rejected.")}>
        {rejectLabel}
      </Button>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
    </div>
  )
}
