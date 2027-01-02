"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/ui/button"
import { Table } from "@/ui/table"

export const AdminMentorshipManager = ({
  tab,
  requests,
  mentors,
}: {
  tab: string
  requests: { id: string; status: string; mentorName: string; requesterName: string; goal: string | null }[]
  mentors: { accountId: string; fullName: string; offering: boolean; hiddenByStaff: boolean; availability: string }[]
}) => {
  const router = useRouter()
  const [error, setError] = useState("")
  const moderate = async (accountId: string, action: "hide" | "show" | "remove") => {
    setError("")
    const response = await fetch("/api/mentorship", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ moderateAccountId: accountId, action }),
    })
    if (!response.ok) {
      setError("The mentor could not be updated")
      return
    }
    router.refresh()
  }
  if (tab === "mentors") {
    return (
      <div>
        {error ? <p role="alert">{error}</p> : null}
        <Table headers={["Mentor", "Status", "Action"]}>
          {mentors.map((row) => (
            <tr key={row.accountId} className="border-t border-[var(--color-border)]">
              <td className="px-3 py-3">{row.fullName}</td>
              <td className="px-3 py-3">{row.hiddenByStaff ? "Hidden" : row.offering ? row.availability : "Not offering"}</td>
              <td className="px-3 py-3">
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="secondary" onClick={() => void moderate(row.accountId, row.hiddenByStaff ? "show" : "hide")}>
                    {row.hiddenByStaff ? "Unhide" : "Hide"}
                  </Button>
                  <Button type="button" variant="danger" onClick={() => void moderate(row.accountId, "remove")}>
                    Remove mentor status
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      </div>
    )
  }
  return (
    <Table headers={["Mentor", "Requester", "Goal", "Status"]}>
      {requests.map((row) => (
        <tr key={row.id} className="border-t border-[var(--color-border)]">
          <td className="px-3 py-3">{row.mentorName}</td>
          <td className="px-3 py-3">{row.requesterName}</td>
          <td className="px-3 py-3">{row.goal ?? "—"}</td>
          <td className="px-3 py-3">{row.status}</td>
        </tr>
      ))}
    </Table>
  )
}
