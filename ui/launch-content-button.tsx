"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"

export const LaunchContentButton = () => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const run = async () => {
    setError("")
    const response = await fetch("/api/admin/launch-content", { method: "POST" })
    const body = (await response.json()) as { error?: string; created?: number }
    if (!response.ok) {
      setError(body.error ?? "Launch content could not be published")
      return
    }
    setMessage(`Published ${body.created ?? 0} new launch items. Existing titles were left unchanged.`)
  }
  return (
    <div className="mb-6 space-y-2">
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Button type="button" variant="secondary" onClick={() => void run()}>
        Publish launch content
      </Button>
    </div>
  )
}
