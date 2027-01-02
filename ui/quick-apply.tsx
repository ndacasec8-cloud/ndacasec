"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { ConfirmDialog } from "@/ui/confirm-dialog"

type Preview = {
  profile: { fullName: string; completeness: number; missing: string[]; cvDocumentId: string | null }
  eligibility: { eligible: boolean; reasons: string[] }
  gates: {
    verified: boolean
    profileComplete: boolean
    eligible: boolean
    listingOpen: boolean
    deadlineOpen: boolean
    duplicate: boolean
  }
  existingApplicationId: string | null
  questions: { id: string; required: boolean }[]
}

export const QuickApply = ({
  opportunityId,
  signedIn,
  externalApplyUrl,
  applied,
}: {
  opportunityId: string
  signedIn: boolean
  externalApplyUrl?: string | null
  applied: boolean
}) => {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [done, setDone] = useState(applied)
  const [preview, setPreview] = useState<Preview | null>(null)
  const [note, setNote] = useState("")

  if (externalApplyUrl) {
    return (
      <Button href={externalApplyUrl} >
        Quick Apply
      </Button>
    )
  }
  if (!signedIn) {
    return <Button href={`/login?next=${encodeURIComponent(`/opportunities/${opportunityId}`)}`}>Quick Apply</Button>
  }
  if (done) return <Button type="button" variant="secondary" disabled>Applied</Button>

  const start = async () => {
    setError("")
    const response = await fetch(`/api/applications?preview=${opportunityId}`)
    const body = (await response.json()) as Preview & { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not check this application")
      return
    }
    setPreview(body)
    setOpen(true)
  }

  const submit = async () => {
    if (!preview) return
    setBusy(true)
    const response = await fetch("/api/applications", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ opportunityId, answers: [] }),
    })
    const body = (await response.json()) as { error?: string }
    setBusy(false)
    if (!response.ok) {
      setError(body.error ?? "Application could not be submitted")
      return
    }
    setDone(true)
    setOpen(false)
  }

  const blocked = preview
    ? preview.existingApplicationId
      ? "You have already applied."
      : !preview.gates.verified
        ? "Your account must be verified before you apply."
        : !preview.gates.profileComplete
          ? `Complete your profile first. Missing: ${preview.profile.missing.join(", ")}.`
          : !preview.gates.eligible
            ? preview.eligibility.reasons.join(" ")
            : !preview.gates.listingOpen || !preview.gates.deadlineOpen
              ? "This listing is not open for applications."
              : preview.questions.some((question) => question.required)
                ? "This listing has required questions. Open View Details to answer them."
                : ""
    : ""

  return (
    <div>
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Button type="button" onClick={() => void start()}>Quick Apply</Button>
      <ConfirmDialog
        open={open}
        title="Submit this application?"
        confirmLabel="Submit application"
        busy={busy}
        confirmDisabled={Boolean(blocked)}
        onCancel={() => setOpen(false)}
        onConfirm={() => void submit()}
      >
        {blocked ? (
          <p>
            {blocked}{" "}
            <a href="/student/profile" className="underline">Open your profile</a>
          </p>
        ) : (
          <div className="grid gap-2">
            <p>
              {preview?.profile.fullName} · {preview?.profile.completeness}% complete
              {preview?.profile.cvDocumentId ? " · saved CV will be attached" : ""}
            </p>
            <label className="grid gap-1">
              Optional note
              <textarea className="min-h-20 rounded border px-3 py-2" value={note} onChange={(event) => setNote(event.target.value)} />
            </label>
          </div>
        )}
      </ConfirmDialog>
    </div>
  )
}
