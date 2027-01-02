"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select, Textarea } from "@/ui/field"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

export type EventRow = {
  id: string
  title: string
  description: string
  startsAt: string
  location: string
  organiser: string
  status: string
}

export type ResourceRow = {
  id: string
  title: string
  description: string
  categorySlug: string | null
  externalUrl: string | null
  status: string
}

export type AnnouncementRow = {
  id: string
  title: string
  body: string
  audience: string
  status: string
}

const TABS = ["Events", "Resources", "Announcements", "Pages"] as const

export const AdminContentManager = ({
  initialTab = "Events",
  initialEvents,
  initialResources,
  initialAnnouncements,
}: {
  initialTab?: (typeof TABS)[number]
  initialEvents: EventRow[]
  initialResources: ResourceRow[]
  initialAnnouncements: AnnouncementRow[]
}) => {
  const [tab, setTab] = useState<(typeof TABS)[number]>(initialTab)
  const [events, setEvents] = useState(initialEvents)
  const [resources, setResources] = useState(initialResources)
  const [announcements, setAnnouncements] = useState(initialAnnouncements)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  // Event form
  const [evTitle, setEvTitle] = useState("")
  const [evDesc, setEvDesc] = useState("")
  const [evDate, setEvDate] = useState("")
  const [evLocation, setEvLocation] = useState("")
  const [evOrganiser, setEvOrganiser] = useState("")

  // Resource form
  const [resTitle, setResTitle] = useState("")
  const [resDesc, setResDesc] = useState("")
  const [resCategory, setResCategory] = useState("career-guide")
  const [resUrl, setResUrl] = useState("")

  // Announcement form
  const [annTitle, setAnnTitle] = useState("")
  const [annBody, setAnnBody] = useState("")
  const [annAudience, setAnnAudience] = useState("all")

  // Page form
  const [pageSlug, setPageSlug] = useState("career-guidance")
  const [pageTitle, setPageTitle] = useState("")
  const [pageBody, setPageBody] = useState("")

  const createEvent = async () => {
    setError("")
    setMessage("")
    if (!evOrganiser.trim()) {
      setError("Enter who is organising the event.")
      return
    }
    const response = await fetch("/api/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title: evTitle,
        description: evDesc,
        startsAt: evDate ? new Date(evDate).toISOString() : new Date(Date.now() + 7 * 86400000).toISOString(),
        location: evLocation,
        organiser: evOrganiser.trim(),
        status: "published",
      }),
    })
    const body = (await response.json()) as EventRow & { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not save event")
      return
    }
    setEvents((current) => [body, ...current])
    setEvTitle("")
    setEvDesc("")
    setEvLocation("")
    setMessage("Event published.")
  }

  const updateEventStatus = async (row: EventRow, status: "published" | "cancelled" | "archived") => {
    setError("")
    setMessage("")
    const response = await fetch("/api/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...row, status }),
    })
    if (!response.ok) {
      setError("Could not update event")
      return
    }
    setEvents((current) => current.map((item) => (item.id === row.id ? { ...item, status } : item)))
    setMessage(`Event marked ${status}.`)
  }

  const createResource = async () => {
    setError("")
    setMessage("")
    const response = await fetch("/api/resources", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title: resTitle,
        description: resDesc,
        categorySlug: resCategory,
        externalUrl: resUrl || undefined,
        status: "published",
      }),
    })
    const body = (await response.json()) as ResourceRow & { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not save resource")
      return
    }
    setResources((current) => [body, ...current])
    setResTitle("")
    setResDesc("")
    setResUrl("")
    setMessage("Resource published.")
  }

  const createAnnouncement = async () => {
    setError("")
    setMessage("")
    const response = await fetch("/api/content", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        kind: "announcement",
        title: annTitle,
        body: annBody,
        audience: annAudience,
        status: "published",
      }),
    })
    const body = (await response.json()) as AnnouncementRow & { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not publish announcement")
      return
    }
    setAnnouncements((current) => [body, ...current])
    setAnnTitle("")
    setAnnBody("")
    setMessage("Announcement published.")
  }

  const savePage = async () => {
    setError("")
    setMessage("")
    const response = await fetch("/api/content", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        kind: "page",
        slug: pageSlug,
        title: pageTitle,
        body: pageBody,
        status: "published",
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not save page")
      return
    }
    setMessage(`Page "${pageSlug}" published.`)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {TABS.map((item) => (
          <button
            key={item}
            type="button"
            className={`min-h-10 rounded-lg px-4 text-sm font-semibold ${
              tab === item ? "bg-[var(--color-primary)] text-white" : "bg-white text-gray-700 border border-gray-200"
            }`}
            onClick={() => setTab(item)}
          >
            {item}
          </button>
        ))}
      </div>

      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}

      {tab === "Events" ? (
        <div className="space-y-6">
          <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="text-base font-semibold text-gray-900">Publish new event</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <Field id="ev-title" label="Event title">
                <Input id="ev-title" value={evTitle} onChange={(e) => setEvTitle(e.target.value)} />
              </Field>
              <Field id="ev-date" label="Start date & time">
                <Input id="ev-date" type="datetime-local" value={evDate} onChange={(e) => setEvDate(e.target.value)} />
              </Field>
              <Field id="ev-loc" label="Location">
                <Input id="ev-loc" value={evLocation} onChange={(e) => setEvLocation(e.target.value)} />
              </Field>
              <Field id="ev-org" label="Organiser">
                <Input id="ev-org" value={evOrganiser} onChange={(e) => setEvOrganiser(e.target.value)} />
              </Field>
            </div>
            <Field id="ev-desc" label="Description">
              <Textarea id="ev-desc" value={evDesc} onChange={(e) => setEvDesc(e.target.value)} />
            </Field>
            <Button type="button" onClick={() => void createEvent()}>
              Publish event
            </Button>
          </section>

          <Table headers={["Event", "Date", "Location", "Status", "Actions"]}>
            {events.map((row) => (
              <tr key={row.id} className="border-t border-[var(--color-border)]">
                <td className="px-3 py-3 font-medium text-gray-900">{row.title}</td>
                <td className="px-3 py-3 text-xs text-gray-600">{String(row.startsAt).slice(0, 10)}</td>
                <td className="px-3 py-3 text-sm">{row.location}</td>
                <td className="px-3 py-3">
                  <StatusBadge status={row.status} />
                </td>
                <td className="px-3 py-3">
                  <div className="flex flex-wrap gap-2">
                    {row.status !== "published" ? (
                      <Button type="button" onClick={() => void updateEventStatus(row, "published")}>
                        Publish
                      </Button>
                    ) : null}
                    {row.status === "published" ? (
                      <Button type="button" variant="secondary" onClick={() => void updateEventStatus(row, "cancelled")}>
                        Cancel
                      </Button>
                    ) : null}
                    {row.status !== "archived" ? (
                      <Button type="button" variant="secondary" onClick={() => void updateEventStatus(row, "archived")}>
                        Archive
                      </Button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        </div>
      ) : null}

      {tab === "Resources" ? (
        <div className="space-y-6">
          <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="text-base font-semibold text-gray-900">Publish career resource or video</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <Field id="res-title" label="Title">
                <Input id="res-title" value={resTitle} onChange={(e) => setResTitle(e.target.value)} />
              </Field>
              <Field id="res-cat" label="Category">
                <Input id="res-cat" value={resCategory} onChange={(e) => setResCategory(e.target.value)} />
              </Field>
              <Field id="res-url" label="External link or video URL">
                <Input id="res-url" placeholder="https://..." value={resUrl} onChange={(e) => setResUrl(e.target.value)} />
              </Field>
            </div>
            <Field id="res-desc" label="Description">
              <Textarea id="res-desc" value={resDesc} onChange={(e) => setResDesc(e.target.value)} />
            </Field>
            <Button type="button" onClick={() => void createResource()}>
              Publish resource
            </Button>
          </section>

          <Table headers={["Title", "Category", "Link", "Status"]}>
            {resources.map((row) => (
              <tr key={row.id} className="border-t border-[var(--color-border)]">
                <td className="px-3 py-3 font-medium text-gray-900">{row.title}</td>
                <td className="px-3 py-3 text-sm">{row.categorySlug ?? "—"}</td>
                <td className="px-3 py-3 text-xs text-gray-600">{row.externalUrl ?? "File"}</td>
                <td className="px-3 py-3">
                  <StatusBadge status={row.status} />
                </td>
              </tr>
            ))}
          </Table>
        </div>
      ) : null}

      {tab === "Announcements" ? (
        <div className="space-y-6">
          <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="text-base font-semibold text-gray-900">Post announcement</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <Field id="ann-title" label="Headline">
                <Input id="ann-title" value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} />
              </Field>
              <Field id="ann-aud" label="Audience">
                <Select id="ann-aud" value={annAudience} onChange={(e) => setAnnAudience(e.target.value)}>
                  <option value="all">Public &amp; all signed-in users</option>
                  <option value="student">Students</option>
                  <option value="alumni">Alumni</option>
                  <option value="employer">Employers</option>
                </Select>
              </Field>
            </div>
            <Field id="ann-body" label="Message">
              <Textarea id="ann-body" value={annBody} onChange={(e) => setAnnBody(e.target.value)} />
            </Field>
            <Button type="button" onClick={() => void createAnnouncement()}>
              Publish announcement
            </Button>
          </section>

          <Table headers={["Title", "Audience", "Status"]}>
            {announcements.map((row) => (
              <tr key={row.id} className="border-t border-[var(--color-border)]">
                <td className="px-3 py-3 font-medium text-gray-900">{row.title}</td>
                <td className="px-3 py-3 text-sm">{row.audience}</td>
                <td className="px-3 py-3">
                  <StatusBadge status={row.status} />
                </td>
              </tr>
            ))}
          </Table>
        </div>
      ) : null}

      {tab === "Pages" ? (
        <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
          <h2 className="text-base font-semibold text-gray-900">Create or update informational page</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Field id="page-slug" label="Page slug">
              <Input id="page-slug" value={pageSlug} onChange={(e) => setPageSlug(e.target.value)} />
            </Field>
            <Field id="page-title" label="Page title">
              <Input id="page-title" value={pageTitle} onChange={(e) => setPageTitle(e.target.value)} />
            </Field>
          </div>
          <Field id="page-body" label="Page content">
            <Textarea id="page-body" rows={6} value={pageBody} onChange={(e) => setPageBody(e.target.value)} />
          </Field>
          <Button type="button" onClick={() => void savePage()}>
            Publish page
          </Button>
        </section>
      ) : null}
    </div>
  )
}
