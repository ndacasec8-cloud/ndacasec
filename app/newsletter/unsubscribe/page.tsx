"use client"

import { useState } from "react"
import { useSearchParams } from "next/navigation"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"

export default function NewsletterUnsubscribePage() {
  const params = useSearchParams()
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const unsubscribe = async () => {
    const response = await fetch("/api/newsletter/unsubscribe", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: params.get("token") ?? "" }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "This unsubscribe link is not valid")
      return
    }
    setMessage("You have been unsubscribed.")
  }

  return (
    <main className="mx-auto max-w-lg space-y-4 px-4 py-16">
      <h1 className="text-2xl font-semibold">Unsubscribe</h1>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Button type="button" onClick={() => void unsubscribe()}>
        Unsubscribe from the newsletter
      </Button>
    </main>
  )
}
