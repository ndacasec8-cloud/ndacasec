"use client"

import { useRef, useState, type ReactNode } from "react"
import { CircleAlert, CircleCheck, ImageUp, Trash2 } from "lucide-react"
import { Button } from "@/ui/button"

const MAX_BYTES = 2_000_000
const TYPES = ["image/png", "image/jpeg", "image/webp"]

const sendImage = (slot: string, file: File, onProgress: (percent: number) => void) =>
  new Promise<{ src: string; warnings: string[] }>((resolve, reject) => {
    const request = new XMLHttpRequest()
    const form = new FormData()
    form.set("assetId", slot)
    form.set("file", file)
    request.open("POST", "/api/overlay/assets")
    request.responseType = "json"
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100))
    }
    request.onerror = () => reject(new Error("The image could not be uploaded. Check your connection and try again."))
    request.onload = () => {
      const body = request.response as { error?: string; src?: string; warnings?: string[] } | null
      if (request.status === 200 && body?.src) resolve({ src: body.src, warnings: body.warnings ?? [] })
      else reject(new Error(body?.error ?? "The image could not be uploaded. Try again."))
    }
    request.send(form)
  })

export const ImageUpload = ({
  label,
  help,
  slot,
  src,
  isDefault,
  defaultText,
  defaultPreview,
  wide = false,
  onChange,
  onRemove,
}: {
  label: string
  help: string
  slot: string
  src: string
  isDefault: boolean
  defaultText: string
  defaultPreview?: ReactNode
  wide?: boolean
  onChange: (src: string) => void
  onRemove: () => void
}) => {
  const input = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState("")
  const [done, setDone] = useState("")
  const labelId = `${slot}-image-label`
  const helpId = `${slot}-image-help`
  const busy = progress !== null

  const choose = async (file: File) => {
    setDone("")
    setError("")
    if (!TYPES.includes(file.type)) {
      setError("Choose a PNG, JPEG or WebP image.")
      return
    }
    if (file.size > MAX_BYTES) {
      setError("This image is larger than 2 MB. Choose a smaller one.")
      return
    }
    setProgress(0)
    try {
      const uploaded = await sendImage(slot, file, setProgress)
      onChange(uploaded.src)
      setDone(
        uploaded.warnings.length
          ? `Image uploaded. ${uploaded.warnings.join(" ")} Select Publish to show it on the live site.`
          : "Image uploaded. Select Publish to show it on the live site.",
      )
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The image could not be uploaded. Try again.")
    } finally {
      setProgress(null)
    }
  }

  return (
    <div id={slot === "logo" ? "logo" : undefined} role="group" aria-labelledby={labelId} aria-describedby={helpId} className="rounded border border-[var(--color-border)] bg-[var(--color-card)] p-4 md:col-span-2">
      <p id={labelId} className="text-sm font-semibold text-[var(--color-heading)]">{label}</p>
      <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className={`flex h-24 flex-shrink-0 items-center justify-center overflow-hidden rounded border border-[var(--color-border)] bg-[var(--color-muted)] ${wide ? "w-40" : "w-24"}`}>
          {isDefault && defaultPreview ? (
            defaultPreview
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt={`Current image: ${label}`}
              className={`h-full w-full ${wide ? "object-cover" : "object-contain p-1"}`}
            />
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <p className="type-help">{isDefault ? defaultText : "You uploaded this image."}</p>
          <p id={helpId} className="type-help">
            {help} PNG, JPEG or WebP, up to 2 MB. It goes live after you select Publish.
          </p>
          <input
            ref={input}
            type="file"
            accept={TYPES.join(",")}
            className="sr-only"
            tabIndex={-1}
            aria-label={`${label} file`}
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ""
              if (file) void choose(file)
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" className="gap-2 text-sm" disabled={busy} onClick={() => input.current?.click()}>
              <ImageUp size={18} aria-hidden="true" />
              {isDefault ? "Upload image" : "Change image"}
              <span className="sr-only">: {label}</span>
            </Button>
            {isDefault ? null : (
              <Button
                type="button"
                variant="secondary"
                className="gap-2 text-sm"
                disabled={busy}
                onClick={() => {
                  onRemove()
                  setError("")
                  setDone("Image removed. Select Publish to apply this to the live site.")
                }}
              >
                <Trash2 size={18} aria-hidden="true" />
                Remove
                <span className="sr-only">: {label}</span>
              </Button>
            )}
          </div>
          {busy ? (
            <div>
              <p className="type-help">Uploading, {progress}%</p>
              <progress className="mt-1 h-2 w-full accent-[var(--color-primary)]" max={100} value={progress} aria-label={`Uploading ${label}`} />
            </div>
          ) : null}
          <p role="status" className="text-sm text-[var(--color-foreground)]">
            {done ? (
              <span className="inline-flex items-start gap-2">
                <CircleCheck size={18} className="mt-0.5 flex-shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
                {done}
              </span>
            ) : null}
          </p>
          {error ? (
            <p role="alert" className="inline-flex items-start gap-2 text-sm text-[var(--color-destructive)]">
              <CircleAlert size={18} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  )
}
