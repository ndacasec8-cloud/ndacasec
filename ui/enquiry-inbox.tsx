"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Textarea } from "@/ui/field"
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

  const reply = async (id: string, text: string) => {
    setError("")
    const response = await fetch("/api/admin/enquiries", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, reply: text }),
    })
    const body = (await response.json()) as { error?: string; status?: string }
    if (!response.ok) {
      setError(body.error ?? "The reply could not be sent")
      return
    }
    setRows((current) => current.map((row) => (row.id === id ? { ...row, status: body.status ?? "answered" } : row)))
  }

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
        <p className="rounded border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-6 text-center type-help">
          No enquiries yet.
        </p>
      ) : (
        <>
          <ul className="space-y-3 md:hidden">
            {rows.map((row) => (
              <li key={row.id} className="rounded border border-[var(--color-border)] bg-[var(--color-card)] p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-[var(--color-heading)]">{row.subject}</p>
                    <p className="type-help">
                      {row.name} · {row.email}
                    </p>
                  </div>
                  <StatusBadge status={row.status} />
                </div>
                <p className="mt-3 whitespace-pre-wrap type-help">{row.message}</p>
                <p className="mt-2 type-help">Received {row.createdAt.slice(0, 10)}</p>
                {row.status !== "closed" ? (
                  <form
                    className="mt-3 grid gap-2"
                    onSubmit={(event) => {
                      event.preventDefault()
                      const form = new FormData(event.currentTarget)
                      void reply(row.id, String(form.get("reply") ?? ""))
                    }}
                  >
                    <Field
                      id={`reply-mobile-${row.id}`}
                      label="Reply"
                      required
                      hint="The person who wrote in will see this reply in their enquiry list."
                    >
                      <Textarea id={`reply-mobile-${row.id}`} name="reply" required />
                    </Field>
                    <div className="flex flex-wrap gap-2">
                      <Button type="submit">Send reply</Button>
                      <Button type="button" variant="secondary" onClick={() => void close(row.id)}>
                        Close
                      </Button>
                    </div>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
          <div className="hidden md:block">
            <Table headers={["From", "Subject", "Received", "Status", "Actions"]}>
              {rows.map((row) => (
                <tr key={row.id} className="border-t border-[var(--color-border)] align-top">
                  <td className="px-4 py-3 text-sm">
                    <p className="font-medium text-[var(--color-heading)]">{row.name}</p>
                    <p className="text-[var(--color-muted-foreground)]">{row.email}</p>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <p className="font-medium text-[var(--color-heading)]">{row.subject}</p>
                    <p className="mt-1 whitespace-pre-wrap text-[var(--color-muted-foreground)]">{row.message}</p>
                  </td>
                  <td className="px-4 py-3 text-sm">{row.createdAt.slice(0, 10)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="px-4 py-3">
                    {row.status !== "closed" ? (
                      <form
                        className="grid gap-2"
                        onSubmit={(event) => {
                          event.preventDefault()
                          const form = new FormData(event.currentTarget)
                          void reply(row.id, String(form.get("reply") ?? ""))
                        }}
                      >
                        <Field
                          id={`reply-desktop-${row.id}`}
                          label="Reply"
                          required
                          hint="The person who wrote in will see this reply in their enquiry list."
                        >
                          <Textarea id={`reply-desktop-${row.id}`} name="reply" required />
                        </Field>
                        <div className="flex flex-wrap gap-2">
                          <Button type="submit">Send reply</Button>
                          <Button type="button" variant="secondary" onClick={() => void close(row.id)}>
                            Close
                          </Button>
                        </div>
                      </form>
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
