"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select, Textarea } from "@/ui/field"
import { ReviewActions } from "@/ui/review-actions"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

export type AdminOpportunityRow = {
  id: string
  title: string
  description: string
  location: string
  categorySlug: string
  status: string
  deadline: string
  isCentreOwned: boolean
}

export const AdminOpportunitiesManager = ({
  initialRows,
  categories,
}: {
  initialRows: AdminOpportunityRow[]
  categories: { slug: string; name: string }[]
}) => {
  const [rows, setRows] = useState<AdminOpportunityRow[]>(initialRows)
  const [statusFilter, setStatusFilter] = useState("")
  const [selected, setSelected] = useState<AdminOpportunityRow | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [requirements, setRequirements] = useState("")
  const [location, setLocation] = useState("")
  const [categorySlug, setCategorySlug] = useState(categories[0]?.slug ?? "internship")
  const [deadline, setDeadline] = useState("")
  const [exceptionExpiry, setExceptionExpiry] = useState("")
  const [exceptionReason, setExceptionReason] = useState("")
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  const reload = async (nextStatus = statusFilter) => {
    const params = new URLSearchParams()
    if (nextStatus) params.set("status", nextStatus)
    const response = await fetch(`/api/admin/opportunities?${params.toString()}`)
    const body = (await response.json()) as { rows?: AdminOpportunityRow[] }
    if (response.ok) setRows(body.rows ?? [])
  }

  const updateListing = async (id: string, decision: "approved" | "paused" | "closed", reason?: string) => {
    setError("")
    setMessage("")
    const response = await fetch(`/api/admin/opportunities/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ decision, reason }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not update listing")
      return
    }
    setMessage(`Listing ${decision}.`)
    await reload()
    if (selected?.id === id) setSelected({ ...selected, status: decision })
  }

  const createCentreListing = async () => {
    setError("")
    setMessage("")
    const response = await fetch("/api/admin/opportunities", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title,
        description,
        requirements: requirements || "See opportunity description.",
        location,
        categorySlug,
        deadline: deadline ? new Date(deadline).toISOString() : new Date(Date.now() + 14 * 86400000).toISOString(),
        applicationInstructions: "Apply through the portal.",
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not create centre listing")
      return
    }
    setMessage("Centre-owned opportunity published.")
    setTitle("")
    setDescription("")
    setRequirements("")
    setLocation("")
    setShowCreate(false)
    await reload()
  }

  const grantException = async (opportunityId: string) => {
    setError("")
    setMessage("")
    if (!exceptionExpiry || !exceptionReason.trim()) {
      setError("Enter an exception expiry date and reason.")
      return
    }
    const response = await fetch(`/api/admin/opportunities/${opportunityId}/exceptions`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        expiresAt: new Date(exceptionExpiry).toISOString(),
        reason: exceptionReason.trim(),
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not grant deadline exception")
      return
    }
    setMessage("Deadline exception granted.")
    setExceptionReason("")
  }

  return (
    <div className="space-y-4">
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}

      <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4">
        <div className="w-60">
          <Field id="opp-status" label="Filter by status">
            <Select
              id="opp-status"
              value={statusFilter}
              onChange={(event) => {
                const next = event.target.value
                setStatusFilter(next)
                void reload(next)
              }}
            >
              <option value="">All statuses</option>
              <option value="pending_review">Pending review</option>
              <option value="approved">Approved</option>
              <option value="paused">Paused</option>
              <option value="rejected">Rejected</option>
              <option value="closed">Closed</option>
            </Select>
          </Field>
        </div>
        <Button type="button" onClick={() => setShowCreate((open) => !open)}>
          {showCreate ? "Hide form" : "Create centre-owned listing"}
        </Button>
      </div>

      {showCreate ? (
        <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-gray-900">New centre-owned opportunity</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Field id="new-title" label="Title">
              <Input id="new-title" value={title} onChange={(event) => setTitle(event.target.value)} />
            </Field>
            <Field id="new-location" label="Location">
              <Input id="new-location" value={location} onChange={(event) => setLocation(event.target.value)} />
            </Field>
            <Field id="new-cat" label="Category">
              <Select id="new-cat" value={categorySlug} onChange={(event) => setCategorySlug(event.target.value)}>
                {categories.map((cat) => (
                  <option key={cat.slug} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="new-deadline" label="Application deadline">
              <Input id="new-deadline" type="date" value={deadline} onChange={(event) => setDeadline(event.target.value)} />
            </Field>
          </div>
          <Field id="new-desc" label="Description">
            <Textarea id="new-desc" value={description} onChange={(event) => setDescription(event.target.value)} />
          </Field>
          <Field id="new-req" label="Requirements">
            <Textarea id="new-req" value={requirements} onChange={(event) => setRequirements(event.target.value)} />
          </Field>
          <Button type="button" onClick={() => void createCentreListing()}>
            Publish centre listing
          </Button>
        </section>
      ) : null}

      {selected ? (
        <section className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">{selected.title}</h3>
              <p className="text-xs text-gray-600">
                {selected.location} · {selected.categorySlug} · Deadline {selected.deadline.slice(0, 10)} ·{" "}
                <StatusBadge status={selected.status} />
              </p>
            </div>
            <Button type="button" variant="secondary" onClick={() => setSelected(null)}>
              Close
            </Button>
          </div>
          <p className="text-sm text-gray-700">{selected.description}</p>
          <div className="flex flex-wrap items-end gap-3 border-t border-emerald-200 pt-3">
            <Field id="exc-expiry" label="Deadline exception until">
              <Input id="exc-expiry" type="date" value={exceptionExpiry} onChange={(event) => setExceptionExpiry(event.target.value)} />
            </Field>
            <Field id="exc-reason" label="Exception reason">
              <Input id="exc-reason" placeholder="Why extend deadline?" value={exceptionReason} onChange={(event) => setExceptionReason(event.target.value)} />
            </Field>
            <Button type="button" variant="secondary" onClick={() => void grantException(selected.id)}>
              Grant deadline exception
            </Button>
          </div>
        </section>
      ) : null}

      <Table headers={["Title", "Category", "Status", "Deadline", "Actions"]}>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={5} className="px-3 py-6 text-center text-sm text-gray-500">
              No opportunities found.
            </td>
          </tr>
        ) : (
          rows.map((row) => (
            <tr key={row.id} className="border-t border-[var(--color-border)] align-top">
              <td className="px-3 py-3">
                <button
                  type="button"
                  className="text-left font-medium text-[var(--color-primary)] underline"
                  onClick={() => setSelected(row)}
                >
                  {row.title}
                </button>
                <p className="text-xs text-gray-500">
                  {row.location} {row.isCentreOwned ? "· Centre-owned" : ""}
                </p>
              </td>
              <td className="px-3 py-3 text-sm">{row.categorySlug}</td>
              <td className="px-3 py-3">
                <StatusBadge status={row.status} />
              </td>
              <td className="px-3 py-3 text-xs text-gray-600">{row.deadline.slice(0, 10)}</td>
              <td className="px-3 py-3">
                {row.status === "pending_review" || row.status === "submitted" ? (
                  <ReviewActions
                    endpoint={`/api/admin/opportunities/${row.id}`}
                    approveBody={{ decision: "approved" }}
                    rejectBody={{ decision: "rejected" }}
                    onDone={() => void reload()}
                  />
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {row.status === "approved" ? (
                      <Button type="button" variant="secondary" onClick={() => void updateListing(row.id, "paused", "Paused by centre administrator")}>
                        Pause
                      </Button>
                    ) : null}
                    {row.status === "paused" ? (
                      <Button type="button" onClick={() => void updateListing(row.id, "approved")}>
                        Resume
                      </Button>
                    ) : null}
                    {row.status !== "closed" ? (
                      <Button type="button" variant="secondary" onClick={() => void updateListing(row.id, "closed", "Closed by centre administrator")}>
                        Close
                      </Button>
                    ) : null}
                  </div>
                )}
              </td>
            </tr>
          ))
        )}
      </Table>
    </div>
  )
}
