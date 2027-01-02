"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

type EnquiryRow = {
  id: string
  name: string
  email: string
  subject: string
  message: string
  status: string
  createdAt: string
}

export const EnquiryInbox = ({ initialRows }: { initialRows: EnquiryRow[] }) => {
  const [rows, setRows] = useState(initialRows)
  const [error, setError] = useState("")

  const close = async (id: string) => {
    setError("")
    const response = await fetch("/api/admin/enquiries", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id }),
    })
    const body = (await response.json()) as { error?: string; status?: string }
    if (!response.ok) {
      setError(body.error ?? "The enquiry could not be closed")
      return
    }
    setRows((current) => current.map((row) => (row.id === id ? { ...row, status: body.status ?? "closed" } : row)))
  }

  return (
    <div className="space-y-4">
      {error ? <Alert tone="error">{error}</Alert> : null}
      {rows.length === 0 ? (
        <p className="rounded border border-gray-200 bg-white px-4 py-6 text-center text-sm text-gray-500">
          No enquiries yet.
        </p>
      ) : (
        <>
          <ul className="space-y-3 md:hidden">
            {rows.map((row) => (
              <li key={row.id} className="rounded border border-gray-200 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-gray-900">{row.subject}</p>
                    <p className="text-sm text-gray-600">
                      {row.name} · {row.email}
                    </p>
                  </div>
                  <StatusBadge status={row.status} />
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm text-gray-700">{row.message}</p>
                <p className="mt-2 text-sm text-gray-500">Received {row.createdAt.slice(0, 10)}</p>
                {row.status === "open" ? (
                  <div className="mt-3">
                    <Button type="button" variant="secondary" onClick={() => void close(row.id)}>
                      Close
                    </Button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
          <div className="hidden md:block">
            <Table headers={["From", "Subject", "Received", "Status", "Actions"]}>
              {rows.map((row) => (
                <tr key={row.id} className="border-t border-gray-200 align-top">
                  <td className="px-4 py-3 text-sm">
                    <p className="font-medium text-gray-900">{row.name}</p>
                    <p className="text-gray-600">{row.email}</p>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <p className="font-medium text-gray-900">{row.subject}</p>
                    <p className="mt-1 whitespace-pre-wrap text-gray-600">{row.message}</p>
                  </td>
                  <td className="px-4 py-3 text-sm">{row.createdAt.slice(0, 10)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="px-4 py-3">
                    {row.status === "open" ? (
                      <Button type="button" variant="secondary" onClick={() => void close(row.id)}>
                        Close
                      </Button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </Table>
          </div>
        </>
      )}
    </div>
  )
}
