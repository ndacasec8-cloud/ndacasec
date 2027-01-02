"use client"

import { useState, type FormEvent } from "react"
import { Button } from "@/ui/button"
import { Field } from "@/ui/field"
import { FileUpload } from "@/ui/file-upload"
import { checklistLabel, type ProfileCopy } from "@/ui/profile-fields"

type UploadRowProps = {
  kind: string
  accept: string
  current: { id: string; filename: string } | null
  copy: ProfileCopy
  onSubmit: (event: FormEvent<HTMLFormElement>) => void | Promise<void>
  onRemove?: () => void | Promise<void>
}

export const UploadRow = ({ kind, accept, current, copy, onSubmit, onRemove }: UploadRowProps) => {
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBusy(true)
    try {
      await onSubmit(event)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-4" onSubmit={(event) => void submit(event)}>
      <Field id={kind} label={checklistLabel(kind, copy.labels)}>
        <FileUpload
          id={kind}
          name={kind}
          accept={accept}
          required
          busy={busy}
          current={current}
          onRemove={onRemove ? () => void onRemove() : undefined}
        />
        <div className="mt-3">
          <Button type="submit" variant="secondary" loading={busy}>
            {current ? copy.replace : copy.upload}
          </Button>
        </div>
      </Field>
    </form>
  )
}
