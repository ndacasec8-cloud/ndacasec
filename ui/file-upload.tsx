"use client"

import { useId, useState, type DragEvent } from "react"
import { FileUp, Upload } from "lucide-react"
import { Button } from "@/ui/button"

const guidanceFor = (accept: string) => {
  if (accept.includes("csv") || accept.includes("text/csv")) {
    return "CSV file, within the upload size limit."
  }
  if (accept.includes("image") || accept.includes(".png") || accept.includes(".jpg")) {
    return "JPG, PNG, or WebP, within the image size limit."
  }
  return "PDF, DOC, or DOCX, within the document size limit."
}

export const FileUpload = ({
  id,
  name,
  accept,
  required = false,
  disabled = false,
  busy = false,
  current,
  onRemove,
  onFileChange,
  showEmptyHint = true,
}: {
  id: string
  name?: string
  accept: string
  required?: boolean
  disabled?: boolean
  busy?: boolean
  current?: { id: string; filename: string } | null
  onRemove?: () => void
  onFileChange?: (file: File | null) => void
  showEmptyHint?: boolean
}) => {
  const hintId = useId()
  const [fileName, setFileName] = useState("")
  const [dragging, setDragging] = useState(false)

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
        <FileUp size={20} className="text-[var(--color-primary)]" aria-hidden="true" />
        <span className="text-sm font-medium text-[var(--color-heading)]">Drop a file here, or choose a file</span>
        <span id={hintId} className="type-help">
          {guidanceFor(accept)}
        </span>
        <input
          id={id}
          name={name}
          type="file"
          accept={accept}
          required={required && !current}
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
