"use client"

import { useId, useState, type DragEvent } from "react"
import { FileUp, Image as ImageIcon, Upload } from "lucide-react"
import { Button } from "@/ui/button"

const defaultMaxBytes = (accept: string) => {
  if (accept.includes("image") || accept.includes(".png") || accept.includes(".jpg") || accept.includes(".webp")) {
    return 2 * 1024 * 1024
  }
  return 10 * 1024 * 1024
}

const guidanceFor = (accept: string, maxBytes: number) => {
  const mb = Math.max(1, Math.round(maxBytes / (1024 * 1024)))
  if (accept.includes("csv") || accept.includes("text/csv")) {
    return `CSV file, max ${mb} MB.`
  }
  if (accept.includes("image") || accept.includes(".png") || accept.includes(".jpg") || accept.includes(".webp")) {
    return `JPG, PNG, or WebP, max ${mb} MB.`
  }
  return `PDF, DOC, or DOCX, max ${mb} MB.`
}

export const FileUpload = ({
  id,
  name,
  accept,
  required = false,
  disabled = false,
  busy = false,
  maxBytes,
  current,
  onRemove,
  onFileChange,
  showEmptyHint = true,
  icon = "file",
}: {
  id: string
  name?: string
  accept: string
  required?: boolean
  disabled?: boolean
  busy?: boolean
  maxBytes?: number
  current?: { id: string; filename: string } | null
  onRemove?: () => void
  onFileChange?: (file: File | null) => void
  showEmptyHint?: boolean
  icon?: "file" | "image"
}) => {
  const hintId = useId()
  const [fileName, setFileName] = useState("")
  const [dragging, setDragging] = useState(false)
  const limit = maxBytes ?? defaultMaxBytes(accept)

  const takeFile = (file: File | undefined, input: HTMLInputElement | null) => {
    if (!file || !input) return
    const transfer = new DataTransfer()
    transfer.items.add(file)
    input.files = transfer.files
    setFileName(file.name)
    onFileChange?.(file)
  }

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    const input = document.getElementById(id)
    takeFile(event.dataTransfer.files[0], input instanceof HTMLInputElement ? input : null)
  }

  return (
    <div className="space-y-2">
      <div
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex flex-col items-center gap-2 rounded-[var(--radius)] border border-dashed px-4 py-5 text-center transition-colors duration-150 ${
          dragging ? "border-[var(--color-primary)] bg-[var(--color-muted)]" : "border-[var(--color-border)] bg-[var(--color-background)]"
        }`}
      >
        {icon === "image" ? (
          <ImageIcon size={20} className="text-[var(--color-primary)]" aria-hidden="true" />
        ) : (
          <FileUp size={20} className="text-[var(--color-primary)]" aria-hidden="true" />
        )}
        <span className="text-sm font-medium text-[var(--color-heading)]">Drop a file here, or choose a file</span>
        <span id={hintId} className="type-help">
          {guidanceFor(accept, limit)}
        </span>
        <input
          id={id}
          name={name}
          type="file"
          accept={accept}
          required={required && !current}
          aria-required={required || undefined}
          disabled={disabled || busy}
          aria-describedby={hintId}
          className="sr-only"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0] ?? null
            setFileName(file?.name ?? "")
            onFileChange?.(file)
          }}
        />
        <button
          type="button"
          className="ui-button ui-button-secondary"
          disabled={disabled || busy}
          onClick={() => document.getElementById(id)?.click()}
        >
          <Upload size={16} aria-hidden="true" />
          {current ? "Choose a replacement" : "Choose a file"}
        </button>
      </div>
      {fileName ? <p className="type-value">{fileName}</p> : null}
      {busy ? (
        <div className="h-1.5 overflow-hidden rounded-full bg-[var(--color-muted)]" role="progressbar" aria-label="Upload progress">
          <div className="h-full w-2/3 animate-pulse bg-[var(--color-primary)]" />
        </div>
      ) : null}
      {current ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <a className="font-medium text-[var(--color-primary)] underline" href={`/api/files/${current.id}/content`}>
            {current.filename}
          </a>
          <a className="ui-button ui-button-secondary" href={`/api/files/${current.id}/content`}>
            Download
          </a>
          {onRemove ? (
            <Button type="button" variant="danger" disabled={busy} onClick={onRemove}>
              Remove
            </Button>
          ) : null}
        </div>
      ) : showEmptyHint ? (
        <p className="type-help">No file uploaded yet.</p>
      ) : null}
    </div>
  )
}
