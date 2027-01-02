"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select, Textarea } from "@/ui/field"
import { FileUpload } from "@/ui/file-upload"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"
import { uploadPortalFile } from "@/ui/upload-file"

export type EventRow = {
  id: string
  title: string
  description: string
  startsAt: string
  endsAt?: string | null
  location: string
  mode?: string | null
  meetingOrRegistrationUrl?: string | null
  categorySlug?: string | null
  recordingUrl?: string | null
  summary?: string | null
  organiser: string
  status: string
}

export type ResourceRow = {
  id: string
  title: string
  description: string
  categorySlug: string | null
  kind?: string | null
  thumbnailUrl?: string | null
  duration?: string | null
  speaker?: string | null
  externalUrl: string | null
  documentId: string | null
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
  const [evEnd, setEvEnd] = useState("")
  const [evLocation, setEvLocation] = useState("")
  const [evMode, setEvMode] = useState("in_person")
  const [evLink, setEvLink] = useState("")
  const [evCategory, setEvCategory] = useState("")
  const [evOrganiser, setEvOrganiser] = useState("")
  const [evSummary, setEvSummary] = useState("")
  const [evRecording, setEvRecording] = useState("")

  // Resource form
  const [resTitle, setResTitle] = useState("")
  const [resDesc, setResDesc] = useState("")
  const [resCategory, setResCategory] = useState("career-guide")
  const [resKind, setResKind] = useState("document")
  const [resSpeaker, setResSpeaker] = useState("")
  const [resDuration, setResDuration] = useState("")
  const [resUrl, setResUrl] = useState("")
  const [resId, setResId] = useState("")
  const [resStatus, setResStatus] = useState("published")
  const [resFile, setResFile] = useState<File | null>(null)
  const [resDocumentId, setResDocumentId] = useState<string | null>(null)

  // Announcement form
  const [annTitle, setAnnTitle] = useState("")
  const [annBody, setAnnBody] = useState("")
  const [annAudience, setAnnAudience] = useState("all")
  const [annId, setAnnId] = useState("")
  const [annStatus, setAnnStatus] = useState("published")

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
        endsAt: evEnd ? new Date(evEnd).toISOString() : undefined,
        location: evLocation,
        mode: evMode,
        meetingOrRegistrationUrl: evLink || undefined,
        categorySlug: evCategory || undefined,
        organiser: evOrganiser.trim(),
        summary: evSummary || undefined,
        recordingUrl: evRecording || undefined,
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

  const resetResourceForm = () => {
    setResId("")
    setResTitle("")
    setResDesc("")
    setResUrl("")
    setResFile(null)
    setResDocumentId(null)
    setResStatus("published")
  }

  const saveResource = async (
    status = resStatus,
    row?: Pick<ResourceRow, "id" | "title" | "description" | "categorySlug" | "externalUrl" | "documentId" | "kind" | "speaker" | "duration">,
  ) => {
    setError("")
    setMessage("")
    const id = row?.id ?? resId
    try {
      const documentId = row ? row.documentId : resFile ? await uploadPortalFile(resFile, "career_resource") : resDocumentId
      const response = await fetch("/api/resources", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: id || undefined,
          title: row?.title ?? resTitle,
          description: row?.description ?? resDesc,
          categorySlug: row ? row.categorySlug : resCategory,
          kind: row?.kind ?? resKind,
          speaker: row?.speaker ?? resSpeaker,
          duration: row?.duration ?? resDuration,
          externalUrl: (row ? row.externalUrl : resUrl) || undefined,
          documentId: documentId || undefined,
          status,
        }),
      })
      const body = (await response.json()) as ResourceRow & { error?: string }
      if (!response.ok) {
        setError(body.error ?? "Could not save resource")
        return
      }
      setResources((current) =>
        id ? current.map((item) => (item.id === body.id ? body : item)) : [body, ...current],
      )
      resetResourceForm()
      setMessage(status === "archived" ? "Resource archived." : "Resource saved.")
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Could not save resource")
    }
  }

  const resetAnnouncementForm = () => {
    setAnnId("")
    setAnnTitle("")
    setAnnBody("")
    setAnnAudience("all")
    setAnnStatus("published")
  }

  const saveAnnouncement = async (status = annStatus, row?: AnnouncementRow) => {
    setError("")
    setMessage("")
    const id = row?.id ?? annId
    const response = await fetch("/api/content", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        kind: "announcement",
        id: id || undefined,
        title: row?.title ?? annTitle,
        body: row?.body ?? annBody,
        audience: row?.audience ?? annAudience,
        status,
      }),
    })
    const body = (await response.json()) as AnnouncementRow & { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not save announcement")
      return
    }
    setAnnouncements((current) =>
      id ? current.map((item) => (item.id === body.id ? body : item)) : [body, ...current],
    )
    resetAnnouncementForm()
    setMessage(status === "archived" ? "Announcement archived." : "Announcement saved.")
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
      <div className="ui-tabs" role="tablist" aria-label="Content sections">
        {TABS.map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={tab === item}
            className="ui-tab"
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
          <section className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
            <h2 className="text-base font-semibold text-[var(--color-heading)]">Publish new event</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <Field id="ev-title" label="Event title">
                <Input id="ev-title" value={evTitle} onChange={(e) => setEvTitle(e.target.value)} />
              </Field>
              <Field id="ev-date" label="Start date & time">
                <Input id="ev-date" type="datetime-local" value={evDate} onChange={(e) => setEvDate(e.target.value)} />
              </Field>
              <Field id="ev-end" label="End date & time">
                <Input id="ev-end" type="datetime-local" value={evEnd} onChange={(e) => setEvEnd(e.target.value)} />
              </Field>
              <Field id="ev-mode" label="Mode">
                <Select id="ev-mode" value={evMode} onChange={(e) => setEvMode(e.target.value)}>
                  <option value="in_person">In person</option>
                  <option value="online">Online</option>
                </Select>
              </Field>
              <Field id="ev-loc" label="Location">
                <Input id="ev-loc" value={evLocation} onChange={(e) => setEvLocation(e.target.value)} />
              </Field>
              <Field id="ev-link" label="Meeting or registration link">
                <Input id="ev-link" value={evLink} onChange={(e) => setEvLink(e.target.value)} />
              </Field>
              <Field id="ev-cat" label="Category">
                <Input id="ev-cat" value={evCategory} onChange={(e) => setEvCategory(e.target.value)} />
              </Field>
              <Field id="ev-summary" label="Summary after the event">
                <Input id="ev-summary" value={evSummary} onChange={(e) => setEvSummary(e.target.value)} />
              </Field>
              <Field id="ev-recording" label="Recording URL">
                <Input id="ev-recording" value={evRecording} onChange={(e) => setEvRecording(e.target.value)} />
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
                <td className="px-3 py-3 font-medium text-[var(--color-heading)]">{row.title}</td>
                <td className="px-3 py-3 text-xs text-[var(--color-muted-foreground)]">{String(row.startsAt).slice(0, 10)}</td>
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
          <section className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
            <h2 className="text-base font-semibold text-[var(--color-heading)]">
              {resId ? "Edit career resource" : "Publish career resource or video"}
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <Field id="res-title" label="Title">
                <Input id="res-title" value={resTitle} onChange={(e) => setResTitle(e.target.value)} />
              </Field>
              <Field id="res-cat" label="Category">
                <Input id="res-cat" value={resCategory} onChange={(e) => setResCategory(e.target.value)} />
              </Field>
              <Field id="res-kind" label="Kind">
                <Select id="res-kind" value={resKind} onChange={(e) => setResKind(e.target.value)}>
                  <option value="document">Document</option>
                  <option value="video">Video</option>
                  <option value="link">Link</option>
                </Select>
              </Field>
              <Field id="res-speaker" label="Speaker">
                <Input id="res-speaker" value={resSpeaker} onChange={(e) => setResSpeaker(e.target.value)} />
              </Field>
              <Field id="res-duration" label="Duration">
                <Input id="res-duration" value={resDuration} onChange={(e) => setResDuration(e.target.value)} />
              </Field>
              <Field id="res-url" label="External link or video URL" hint="Leave blank when the resource is a file.">
                <Input id="res-url" placeholder="https://..." value={resUrl} onChange={(e) => setResUrl(e.target.value)} />
              </Field>
              <Field id="res-file" label="File" hint={resDocumentId && !resFile ? "A file is already attached. Choose a new file to replace it." : "PDF or Word document."}>
                <FileUpload
                  id="res-file"
                  accept=".pdf,.docx,application/pdf"
                  showEmptyHint={false}
                  current={resDocumentId && !resFile ? { id: resDocumentId, filename: "Attached file" } : null}
                  onFileChange={(file) => setResFile(file)}
                />
              </Field>
              <Field id="res-status" label="Status">
                <Select id="res-status" value={resStatus} onChange={(e) => setResStatus(e.target.value)}>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </Select>
              </Field>
            </div>
            <Field id="res-desc" label="Description">
              <Textarea id="res-desc" value={resDesc} onChange={(e) => setResDesc(e.target.value)} />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={() => void saveResource()}>
                {resId ? "Save resource" : "Publish resource"}
              </Button>
              {resId ? (
                <Button type="button" variant="secondary" onClick={resetResourceForm}>
                  Cancel edit
                </Button>
              ) : null}
            </div>
          </section>

          <Table headers={["Title", "Category", "Link", "Status", "Actions"]}>
            {resources.map((row) => (
              <tr key={row.id} className="border-t border-[var(--color-border)]">
                <td className="px-3 py-3 font-medium text-[var(--color-heading)]">{row.title}</td>
                <td className="px-3 py-3 text-sm">{row.categorySlug ?? "—"}</td>
                <td className="px-3 py-3 text-xs text-[var(--color-muted-foreground)]">{row.externalUrl ?? (row.documentId ? "File" : "—")}</td>
                <td className="px-3 py-3">
                  <StatusBadge status={row.status} />
                </td>
                <td className="px-3 py-3">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        setResId(row.id)
                        setResTitle(row.title)
                        setResDesc(row.description)
                        setResCategory(row.categorySlug ?? "")
                        setResUrl(row.externalUrl ?? "")
                        setResDocumentId(row.documentId)
                        setResFile(null)
                        setResStatus(row.status)
                      }}
                    >
                      Edit
                    </Button>
                    {row.status !== "archived" ? (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => void saveResource("archived", row)}
                      >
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

      {tab === "Announcements" ? (
        <div className="space-y-6">
          <section className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
            <h2 className="text-base font-semibold text-[var(--color-heading)]">
              {annId ? "Edit announcement" : "Post announcement"}
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <Field id="ann-title" label="Headline">
                <Input id="ann-title" value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} />
              </Field>
              <Field id="ann-aud" label="Audience">
                <Select id="ann-aud" value={annAudience} onChange={(e) => setAnnAudience(e.target.value)}>
                  <option value="all">Everyone, including the public site</option>
                  <option value="public">Public site only</option>
                  <option value="student">Students</option>
                  <option value="alumni">Alumni</option>
                  <option value="employer">Employers</option>
                  <option value="counsellor">Counsellors</option>
                </Select>
              </Field>
              <Field id="ann-status" label="Status">
                <Select id="ann-status" value={annStatus} onChange={(e) => setAnnStatus(e.target.value)}>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </Select>
              </Field>
            </div>
            <Field id="ann-body" label="Message">
              <Textarea id="ann-body" value={annBody} onChange={(e) => setAnnBody(e.target.value)} />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={() => void saveAnnouncement()}>
                {annId ? "Save announcement" : "Publish announcement"}
              </Button>
              {annId ? (
                <Button type="button" variant="secondary" onClick={resetAnnouncementForm}>
                  Cancel edit
                </Button>
              ) : null}
            </div>
          </section>

          <Table headers={["Title", "Audience", "Status", "Actions"]}>
            {announcements.map((row) => (
              <tr key={row.id} className="border-t border-[var(--color-border)]">
                <td className="px-3 py-3 font-medium text-[var(--color-heading)]">{row.title}</td>
                <td className="px-3 py-3 text-sm">{row.audience}</td>
                <td className="px-3 py-3">
                  <StatusBadge status={row.status} />
                </td>
                <td className="px-3 py-3">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        setAnnId(row.id)
                        setAnnTitle(row.title)
                        setAnnBody(row.body)
                        setAnnAudience(row.audience)
                        setAnnStatus(row.status)
                      }}
                    >
                      Edit
                    </Button>
                    {row.status !== "archived" ? (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => void saveAnnouncement("archived", row)}
                      >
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

      {tab === "Pages" ? (
        <section className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
          <h2 className="text-base font-semibold text-[var(--color-heading)]">Create or update informational page</h2>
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
