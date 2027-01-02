"use client"

import { useState } from "react"
import Link from "next/link"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"

type Recommendation = {
  opportunityId: string
  title: string
  reasons: string[]
}

export const RecommendationList = ({ initialRows }: { initialRows: Recommendation[] }) => {
  const [rows, setRows] = useState(initialRows)
  const [error, setError] = useState("")

  const dismiss = async (opportunityId: string) => {
    const response = await fetch("/api/recommendations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "dismiss", opportunityId }),
    })
    if (!response.ok) {
      setError("Recommendation could not be dismissed")
      return
    }
    setRows((current) => current.filter((row) => row.opportunityId !== opportunityId))
  }

  return (
    <div className="space-y-3">
      {error ? <Alert tone="error">{error}</Alert> : null}
      {rows.length === 0 ? (
        <div className="space-y-3">
          <p>No recommendations right now.</p>
          <Button href="/opportunities" variant="secondary">
            Browse opportunities
          </Button>
        </div>
      ) : null}
      {rows.map((row) => (
        <article
          key={row.opportunityId}
          className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-4"
        >
          <Link href={`/opportunities/${row.opportunityId}`} className="text-xl font-semibold underline">
            {row.title}
          </Link>
          <p className="mt-2">{row.reasons.join(" · ")}</p>
          <div className="mt-3">
            <Button type="button" variant="secondary" onClick={() => void dismiss(row.opportunityId)}>
              Dismiss
            </Button>
          </div>
        </article>
      ))}
    </div>
  )
}
