"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/ui/button"
import { ConfirmDialog } from "@/ui/confirm-dialog"

export const AdminAvatarRemove = ({ accountId, name }: { accountId: string; name: string }) => {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const remove = async () => {
    setBusy(true)
    await fetch(`/api/admin/avatars/${accountId}`, { method: "DELETE" })
    setBusy(false)
    setOpen(false)
    router.refresh()
  }
  return (
    <>
      <Button type="button" variant="danger" onClick={() => setOpen(true)}>
        Remove photo
      </Button>
      <ConfirmDialog
        open={open}
        title={`Remove ${name}'s photo?`}
        confirmLabel="Remove photo"
        tone="danger"
        busy={busy}
        onCancel={() => setOpen(false)}
        onConfirm={() => void remove()}
      >
        The profile picture is deleted. Initials show until a new picture is uploaded.
      </ConfirmDialog>
    </>
  )
}
