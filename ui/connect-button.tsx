"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"

export const ConnectButton = ({
  addresseeAccountId,
  connection,
  viewerId,
  compact = false,
}: {
  addresseeAccountId: string
  viewerId: string
  compact?: boolean
  connection: {
    id: string
    status: string
    requesterAccountId: string
    addresseeAccountId: string
  } | null
}) => {
  const router = useRouter()
  const [error, setError] = useState("")
  const [note, setNote] = useState("")

  const send = async () => {
    setError("")
    const response = await fetch("/api/connections", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ addresseeAccountId, message: note }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "The connection request could not be sent")
      return
    }
    router.refresh()
  }

  const act = async (decision: "accepted" | "declined" | "blocked" | "cancel") => {
    if (!connection) return
    setError("")
    const response = await fetch(`/api/connections/${connection.id}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ decision }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "The connection could not be updated")
      return
    }
    router.refresh()
  }

  if (connection?.status === "accepted") {
    return <Button type="button" variant="secondary" disabled>Connected</Button>
  }
  if (connection?.status === "blocked") {
    return <Button type="button" variant="secondary" disabled>Unavailable</Button>
  }
  if (connection?.status === "pending" && connection.requesterAccountId === viewerId) {
    return (
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" disabled>Pending</Button>
        <Button type="button" variant="ghost" onClick={() => void act("cancel")}>Cancel</Button>
        {error ? <Alert tone="error">{error}</Alert> : null}
      </div>
    )
  }
  if (connection?.status === "pending" && connection.addresseeAccountId === viewerId) {
    return (
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => void act("accepted")}>Accept</Button>
        <Button type="button" variant="secondary" onClick={() => void act("declined")}>Decline</Button>
        {error ? <Alert tone="error">{error}</Alert> : null}
      </div>
    )
  }

  return (
    <div className="grid gap-2">
      {compact ? null : (
        <label className="grid gap-1 text-sm">
          Optional note
          <textarea
            className="min-h-20 rounded-[var(--radius)] border border-[var(--color-border)] px-3 py-2"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </label>
      )}
      <Button type="button" onClick={() => void send()}>Connect</Button>
      {error ? <Alert tone="error">{error}</Alert> : null}
    </div>
  )
}
