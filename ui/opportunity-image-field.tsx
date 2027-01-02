"use client"

import { useState } from "react"
import { FileUpload } from "@/ui/file-upload"

export const OpportunityImageField = ({ opportunityId }: { opportunityId: string }) => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const upload = async (file: File | null) => {
    if (!file) return
    setError("")
    const response = await fetch(`/api/opportunities/${opportunityId}/image`, {
      method: "POST",
      headers: { "content-type": file.type || "application/octet-stream" },
      body: file,
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "The image could not be uploaded")
      return
    }
    setMessage("Image saved.")
  }
  return (
    <div className="space-y-2">
      <p className="font-semibold">Listing image</p>
      {message ? <p className="type-help">{message}</p> : null}
      {error ? <p role="alert">{error}</p> : null}
      <FileUpload
        id={`opportunity-image-${opportunityId}`}
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        maxBytes={5 * 1024 * 1024}
        icon="image"
        onFileChange={(file) => void upload(file)}
      />
    </div>
  )
}
