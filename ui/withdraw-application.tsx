"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"

export const WithdrawApplication = ({ applicationId }: { applicationId: string }) => {
  const [error, setError] = useState("")
  const [done, setDone] = useState(false)

  const withdraw = async () => {
    setError("")
    const response = await fetch(`/api/applications/${applicationId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "withdraw" }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Withdrawal failed")
      return
    }
    setDone(true)
  }

  if (done) return <Alert tone="success">Application withdrawn.</Alert>
  return (
    <div className="mt-6 space-y-3">
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Button type="button" variant="secondary" onClick={() => void withdraw()}>
        Withdraw application
      </Button>
    </div>
  )
}
