"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"

export const ConnectionActions = ({
  connectionId,
  otherAccountId,
  status,
  canRespond,
  canCancel,
}: {
  connectionId: string
  otherAccountId: string
  status: string
  canRespond: boolean
  canCancel: boolean
}) => {
  const router = useRouter()
  const [error, setError] = useState("")
  const act = async (decision: "accepted" | "declined" | "blocked" | "cancel") => {
    setError("")
    const response = await fetch(`/api/connections/${connectionId}`, {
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
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Button href={`/directory/${otherAccountId}`} variant="secondary">
        View profile
      </Button>
      {canCancel ? (
        <Button type="button" variant="secondary" onClick={() => void act("cancel")}>
          Cancel
        </Button>
      ) : null}
      {canRespond ? (
        <>
          <Button type="button" onClick={() => void act("accepted")}>
            Accept
          </Button>
          <Button type="button" variant="secondary" onClick={() => void act("declined")}>
            Decline
          </Button>
          <Button type="button" variant="danger" onClick={() => void act("blocked")}>
            Block
          </Button>
        </>
      ) : null}
      {status === "accepted" ? <p className="type-help">Connected</p> : null}
    </div>
  )
}
