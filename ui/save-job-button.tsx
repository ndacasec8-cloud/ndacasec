"use client"

import { useState } from "react"
import { Button } from "@/ui/button"

export const SaveJobButton = ({ opportunityId }: { opportunityId: string }) => {
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState("")

  const toggle = async () => {
    setError("")
    if (saved) {
      const response = await fetch(`/api/saved-jobs?opportunityId=${opportunityId}`, {
        method: "DELETE",
      })
      if (!response.ok) {
        setError("Could not unsave this listing")
        return
      }
      setSaved(false)
      return
    }
    const response = await fetch("/api/saved-jobs", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ opportunityId }),
    })
    if (!response.ok) {
      setError("Could not save this listing")
      return
    }
    setSaved(true)
  }

  return (
    <div className="mt-4 space-y-2">
      <Button type="button" variant="secondary" onClick={() => void toggle()}>
        {saved ? "Unsave listing" : "Save listing"}
      </Button>
      {error ? <p role="alert">{error}</p> : null}
    </div>
  )
}
