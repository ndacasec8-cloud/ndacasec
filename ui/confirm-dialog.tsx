"use client"

import { useEffect, useId, useRef, type ReactNode } from "react"
import { Button } from "@/ui/button"

export const ConfirmDialog = ({
  open,
  title,
  children,
  confirmLabel,
  tone = "primary",
  busy = false,
  confirmDisabled = false,
  onCancel,
  onConfirm,
}: {
  open: boolean
  title: string
  children: ReactNode
  confirmLabel: string
  tone?: "primary" | "danger"
  busy?: boolean
  confirmDisabled?: boolean
  onCancel: () => void
  onConfirm?: () => void
}) => {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const node = dialog.current
    if (!node) return
    if (open && !node.open) node.showModal()
    if (!open && node.open) node.close()
  }, [open])

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={onCancel}
      onCancel={(event) => {
        if (busy) event.preventDefault()
        else onCancel()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-0 text-[var(--color-heading)] shadow-lg backdrop:bg-[color-mix(in_srgb,var(--color-navy)_45%,transparent)]"
    >
      <div className="space-y-4 p-5">
        <h2 id={titleId} className="text-lg font-semibold">
          {title}
        </h2>
        <div className="text-sm text-[var(--color-foreground)]">{children}</div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" disabled={busy} onClick={onCancel}>
            Cancel
          </Button>
          {onConfirm ? (
            <Button type="button" variant={tone === "danger" ? "danger" : "primary"} loading={busy} disabled={confirmDisabled} onClick={onConfirm}>
              {confirmLabel}
            </Button>
          ) : null}
        </div>
      </div>
    </dialog>
  )
}
