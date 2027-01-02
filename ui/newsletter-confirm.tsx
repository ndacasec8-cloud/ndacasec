"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"

export const NewsletterConfirm = ({ token }: { token: string }) => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const confirm = async () => {
    setError("")
    const response = await fetch("/api/newsletter/confirm", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "This confirmation link is not valid")
      return
    }
    setMessage("Your subscription is confirmed.")
  }

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <h1 className="text-2xl font-semibold text-[var(--color-heading)]">Confirm your subscription</h1>
      <p className="text-sm text-gray-700">Press the button to confirm that you want career updates at this address.</p>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      {message ? null : (
        <Button type="button" onClick={() => void confirm()}>
          Confirm subscription
        </Button>
      )}
    </div>
  )
}
