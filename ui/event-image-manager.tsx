"use client"

import { useState } from "react"
import { Button } from "@/ui/button"
import { FileUpload } from "@/ui/file-upload"

type EventImage = { id: string; position: number; alt: string | null; status: string }

export const EventImageManager = ({ eventId }: { eventId: string }) => {
  const [rows, setRows] = useState<EventImage[]>([])
  const [error, setError] = useState("")

  const refresh = async () => {
    const response = await fetch(`/api/admin/events/${eventId}/images`)
    const body = (await response.json()) as { rows?: EventImage[] }
    setRows(body.rows ?? [])
  }

  const upload = async (file: File | null) => {
    if (!file) return
    setError("")
    const response = await fetch(`/api/admin/events/${eventId}/images`, {
      method: "POST",
      headers: { "content-type": file.type || "application/octet-stream" },
      body: file,
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "The image could not be uploaded")
      return
    }
    await refresh()
  }

  const move = async (index: number, direction: number) => {
    const next = [...rows]
    const target = index + direction
    if (target < 0 || target >= next.length) return
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item)
    const response = await fetch(`/api/admin/events/${eventId}/images`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ imageIds: next.map((row) => row.id) }),
    })
    const body = (await response.json()) as { rows?: EventImage[] }
    setRows(body.rows ?? next)
  }

  const remove = async (id: string) => {
    await fetch(`/api/admin/events/${eventId}/images`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ removeId: id }),
    })
    await refresh()
  }

  return (
    <div className="space-y-3">
      <p className="font-semibold">Event images</p>
      <p className="type-help">Up to 3 images. The first image is the cover.</p>
      {error ? <p role="alert">{error}</p> : null}
      {rows.length < 3 ? (
        <FileUpload
          id={`event-image-${eventId}`}
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          maxBytes={5 * 1024 * 1024}
          icon="image"
          onFileChange={(file) => void upload(file)}
        />
      ) : null}
      <Button type="button" variant="secondary" onClick={() => void refresh()}>
        Refresh images
      </Button>
      <ul className="space-y-2">
        {rows.map((row, index) => (
          <li key={row.id} className="flex flex-wrap items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/event-images/${row.id}/480`} alt={row.alt ?? ""} className="h-16 w-24 rounded object-cover" />
            <span className="text-sm">{index === 0 ? "Cover" : `Image ${index + 1}`}</span>
            <Button type="button" variant="secondary" onClick={() => void move(index, -1)}>Move up</Button>
            <Button type="button" variant="secondary" onClick={() => void move(index, 1)}>Move down</Button>
            {index !== 0 ? (
              <Button type="button" variant="secondary" onClick={() => void move(index, -index)}>Set cover</Button>
            ) : null}
            <Button type="button" variant="danger" onClick={() => void remove(row.id)}>Remove</Button>
          </li>
        ))}
      </ul>
    </div>
  )
}
