"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/ui/button"

export const MentorshipActions = ({
  requestId,
  canRespond,
  canCancel,
}: {
  requestId: string
  canRespond: boolean
  canCancel: boolean
}) => {
  const router = useRouter()
  const [note, setNote] = useState("")
  const [scheduledAt, setScheduledAt] = useState("")
  const act = async (decision: "accepted" | "declined" | "cancel") => {
    await fetch("/api/mentorship", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ requestId, decision, note, scheduledAt: scheduledAt || undefined }),
    })
    router.refresh()
  }
  return (
    <div className="mt-3 grid gap-2">
      {canRespond ? (
        <>
          <input className="min-h-11 rounded border px-3" placeholder="Note" value={note} onChange={(event) => setNote(event.target.value)} />
          <input className="min-h-11 rounded border px-3" type="datetime-local" value={scheduledAt} onChange={(event) => setScheduledAt(event.target.value)} />
          <div className="flex gap-2">
            <Button type="button" onClick={() => void act("accepted")}>Accept</Button>
            <Button type="button" variant="secondary" onClick={() => void act("declined")}>Decline</Button>
          </div>
        </>
      ) : null}
      {canCancel ? <Button type="button" variant="secondary" onClick={() => void act("cancel")}>Cancel request</Button> : null}
    </div>
  )
}
