"use client"

import { useState } from "react"
import { Button } from "@/ui/button"

export const EventGallery = ({
  images,
}: {
  images: { id: string; alt: string | null }[]
}) => {
  const [index, setIndex] = useState(0)
  if (images.length === 0) return null
  const current = images[index]
  const go = (next: number) => setIndex((next + images.length) % images.length)
  return (
    <div
      className="mt-6"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") go(index + 1)
        if (event.key === "ArrowLeft") go(index - 1)
      }}
      onTouchStart={(event) => {
        const start = event.changedTouches[0]?.clientX ?? 0
        const node = event.currentTarget
        node.dataset.startX = String(start)
      }}
      onTouchEnd={(event) => {
        const start = Number(event.currentTarget.dataset.startX ?? 0)
        const end = event.changedTouches[0]?.clientX ?? start
        if (end - start > 40) go(index - 1)
        if (start - end > 40) go(index + 1)
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/api/event-images/${current.id}/1600`}
        alt={current.alt ?? ""}
        loading="lazy"
        className="max-h-[28rem] w-full rounded-[var(--radius)] object-cover"
      />
      {images.length > 1 ? (
        <div className="mt-3 flex items-center gap-2">
          <Button type="button" variant="secondary" onClick={() => go(index - 1)}>Previous</Button>
          <p className="type-help">{index + 1} of {images.length}</p>
          <Button type="button" variant="secondary" onClick={() => go(index + 1)}>Next</Button>
        </div>
      ) : null}
    </div>
  )
}
