"use client"

import { useState } from "react"
import { ImagePlus, Trash2 } from "lucide-react"
import { Alert } from "@/ui/alert"
import { Avatar } from "@/ui/avatar"
import { Button } from "@/ui/button"

export const AvatarField = ({
  accountId,
  name,
  ready,
  version,
}: {
  accountId: string
  name: string
  ready: boolean
  version?: number | null
}) => {
  const [currentReady, setCurrentReady] = useState(ready)
  const [currentVersion, setCurrentVersion] = useState(version ?? null)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)

  const upload = async (file: File | undefined) => {
    if (!file) return
    setBusy(true)
    setError("")
    setMessage("")
    const response = await fetch("/api/avatars", {
      method: "POST",
      headers: { "content-type": file.type || "application/octet-stream" },
      body: file,
    })
    const body = (await response.json()) as { error?: string; status?: string; updatedAt?: string | null }
    setBusy(false)
    if (!response.ok) {
      setError(body.error ?? "The picture could not be uploaded")
      return
    }
    setCurrentReady(body.status === "ready")
    setCurrentVersion(body.updatedAt ? new Date(body.updatedAt).getTime() : Date.now())
    setMessage(body.status === "ready" ? "Profile picture saved." : "Picture uploaded. Initials show until it is ready.")
  }

  const remove = async () => {
    setBusy(true)
    setError("")
    const response = await fetch("/api/avatars", { method: "DELETE" })
    const body = (await response.json()) as { error?: string }
    setBusy(false)
    if (!response.ok) {
      setError(body.error ?? "The picture could not be removed")
      return
    }
    setCurrentReady(false)
    setMessage("Profile picture removed.")
  }

  return (
    <div className="mb-6 flex flex-wrap items-center gap-4 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-4">
      <Avatar accountId={accountId} name={name} size={72} ready={currentReady} version={currentVersion} />
      <div className="grid gap-2">
        <p className="font-semibold text-[var(--color-heading)]">Profile picture</p>
        <p className="type-help">JPEG, PNG, WebP, or HEIC. Maximum 5 MB.</p>
        {message ? <Alert tone="success">{message}</Alert> : null}
        {error ? <Alert tone="error">{error}</Alert> : null}
        <div className="flex flex-wrap gap-2">
          <label className="ui-button ui-button-secondary inline-flex min-h-11 cursor-pointer items-center gap-2 px-3">
            <ImagePlus size={18} aria-hidden="true" />
            {currentReady ? "Replace picture" : "Upload picture"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
              className="sr-only"
              disabled={busy}
              onChange={(event) => void upload(event.target.files?.[0])}
            />
          </label>
          {currentReady ? (
            <Button type="button" variant="danger" disabled={busy} onClick={() => void remove()}>
              <Trash2 size={18} aria-hidden="true" />
              Remove
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
