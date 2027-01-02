"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select, Textarea } from "@/ui/field"
import { EventImageManager } from "@/ui/event-image-manager"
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
  documentFilename?: string | null
  status: string
}

export type AnnouncementRow = {
  id: string
  title: string
  body: string
  audience: string
  linkUrl?: string | null
  status: string
}

export type PageRow = {
  id: string
  slug: string
  title: string
  body: string
  status: string
}

export type CategoryOption = { slug: string; name: string }

const TABS = ["Events", "Resources", "Announcements", "Pages"] as const

const toLocalInput = (iso?: string | null) => {
  if (!iso) return ""
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  const pad = (value: number) => String(value).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export const AdminContentManager = ({
  initialTab = "Events",
  initialEvents,
  initialResources,
  initialAnnouncements,
  initialPages = [],
  eventCategories = [],
  resourceCategories = [],
}: {
  initialTab?: (typeof TABS)[number]
  initialEvents: EventRow[]
  initialResources: ResourceRow[]
  initialAnnouncements: AnnouncementRow[]
  initialPages?: PageRow[]
  eventCategories?: CategoryOption[]
  resourceCategories?: CategoryOption[]
}) => {
  const [tab, setTab] = useState<(typeof TABS)[number]>(initialTab)
  const [events, setEvents] = useState(initialEvents)
  const [resources, setResources] = useState(initialResources)
  const [announcements, setAnnouncements] = useState(initialAnnouncements)
  const [pages, setPages] = useState(initialPages)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const [evId, setEvId] = useState("")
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
  const [evStatus, setEvStatus] = useState("published")

  const [resTitle, setResTitle] = useState("")
  const [resDesc, setResDesc] = useState("")
  const [resCategory, setResCategory] = useState("")
  const [resKind, setResKind] = useState("document")
  const [resSpeaker, setResSpeaker] = useState("")
  const [resDuration, setResDuration] = useState("")
  const [resThumbnail, setResThumbnail] = useState("")
  const [resUrl, setResUrl] = useState("")
  const [resId, setResId] = useState("")
  const [resStatus, setResStatus] = useState("published")
  const [resFile, setResFile] = useState<File | null>(null)
  const [resDocumentId, setResDocumentId] = useState<string | null>(null)
  const [resDocumentFilename, setResDocumentFilename] = useState<string | null>(null)

  const [annTitle, setAnnTitle] = useState("")
  const [annBody, setAnnBody] = useState("")
  const [annAudience, setAnnAudience] = useState("all")
  const [annLink, setAnnLink] = useState("")
  const [annId, setAnnId] = useState("")
  const [annStatus, setAnnStatus] = useState("published")

  const [pageId, setPageId] = useState("")
  const [pageSlug, setPageSlug] = useState("")
  const [pageTitle, setPageTitle] = useState("")
  const [pageBody, setPageBody] = useState("")
  const [pageStatus, setPageStatus] = useState("published")

  const resetEventForm = () => {
    setEvId("")
    setEvTitle("")
    setEvDesc("")
    setEvDate("")
    setEvEnd("")
    setEvLocation("")
    setEvMode("in_person")
    setEvLink("")
    setEvCategory("")
    setEvOrganiser("")
    setEvSummary("")
    setEvRecording("")
    setEvStatus("published")
  }

  const loadEvent = (row: EventRow) => {
    setEvId(row.id)
    setEvTitle(row.title)
    setEvDesc(row.description)
    setEvDate(toLocalInput(row.startsAt))
    setEvEnd(toLocalInput(row.endsAt))
    setEvLocation(row.location)
    setEvMode(row.mode === "online" ? "online" : "in_person")
    setEvLink(row.meetingOrRegistrationUrl ?? "")
    setEvCategory(row.categorySlug ?? "")
    setEvOrganiser(row.organiser)
    setEvSummary(row.summary ?? "")
    setEvRecording(row.recordingUrl ?? "")
    setEvStatus(row.status === "draft" || row.status === "cancelled" || row.status === "archived" ? row.status : "published")
    setFieldErrors({})
    setError("")
    setMessage("")
  }

  const saveEvent = async () => {
    setError("")
    setMessage("")
    const nextErrors: Record<string, string> = {}
    if (!evTitle.trim()) nextErrors.evTitle = "Title is required."
    if (!evDesc.trim()) nextErrors.evDesc = "Description is required."
    if (!evDate.trim()) nextErrors.evDate = "Start time is required."
    if (!evLocation.trim()) nextErrors.evLocation = "Location is required."
    if (!evOrganiser.trim()) nextErrors.evOrganiser = "Organiser is required."
    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      setError("Complete the required event fields.")
      return
    }
    const response = await fetch("/api/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        id: evId || undefined,
        title: evTitle,
        description: evDesc,
        startsAt: new Date(evDate).toISOString(),
        endsAt: evEnd ? new Date(evEnd).toISOString() : undefined,
        location: evLocation,
        mode: evMode,
        meetingOrRegistrationUrl: evLink || undefined,
        categorySlug: evCategory || undefined,
        organiser: evOrganiser.trim(),
        summary: evSummary || undefined,
        recordingUrl: evRecording || undefined,
        status: evStatus,
      }),
    })
    const body = (await response.json()) as EventRow & { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not save event")
      return
    }
    setEvents((current) =>
      evId ? current.map((item) => (item.id === body.id ? { ...item, ...body } : item)) : [body, ...current],
    )
    setEvId(body.id)
    setFieldErrors({})
    setMessage(evId ? "Event saved. You can add images below." : "Event published. You can add images below.")
  }

  const updateEventStatus = async (row: EventRow, status: "published" | "cancelled" | "archived") => {
    setError("")
    setMessage("")
    const response = await fetch("/api/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "status", id: row.id, status }),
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
    setResCategory("")
    setResKind("document")
    setResSpeaker("")
    setResDuration("")
    setResThumbnail("")
    setResUrl("")
    setResFile(null)
    setResDocumentId(null)
    setResDocumentFilename(null)
    setResStatus("published")
  }

  const loadResource = (row: ResourceRow) => {
    setResId(row.id)
    setResTitle(row.title)
    setResDesc(row.description)
    setResCategory(row.categorySlug ?? "")
    setResKind(row.kind === "video" || row.kind === "link" ? row.kind : "document")
    setResSpeaker(row.speaker ?? "")
    setResDuration(row.duration ?? "")
    setResThumbnail(row.thumbnailUrl ?? "")
    setResUrl(row.externalUrl ?? "")
    setResDocumentId(row.documentId)
    setResDocumentFilename(row.documentFilename ?? null)
    setResFile(null)
    setResStatus(row.status === "draft" || row.status === "archived" ? row.status : "published")
    setFieldErrors({})
    setError("")
    setMessage("")
  }

  const saveResource = async (status = resStatus) => {
    setError("")
    setMessage("")
    const nextErrors: Record<string, string> = {}
    if (!resTitle.trim()) nextErrors.resTitle = "Title is required."
    if (!resDesc.trim()) nextErrors.resDesc = "Description is required."
    if (resKind === "video" && !resUrl.trim()) nextErrors.resUrl = "A video URL is required."
    if (resKind === "link" && !resUrl.trim()) nextErrors.resUrl = "An external link is required."
    if (resKind === "document" && !resFile && !resDocumentId) nextErrors.resFile = "A file is required."
    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      setError("Complete the required resource fields.")
      return
    }
    try {
      const documentId = resFile ? await uploadPortalFile(resFile, "career_resource") : resDocumentId
      const response = await fetch("/api/resources", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: resId || undefined,
          title: resTitle,
          description: resDesc,
          categorySlug: resCategory || undefined,
          kind: resKind,
          speaker: resKind === "video" ? resSpeaker : "",
          duration: resKind === "video" ? resDuration : "",
          thumbnailUrl: resKind === "video" ? resThumbnail : "",
          externalUrl: resUrl || undefined,
          documentId: documentId || undefined,
          status,
        }),
      })
      const body = (await response.json()) as ResourceRow & { error?: string }
      if (!response.ok) {
        setError(body.error ?? "Could not save resource")
        return
      }
      const nextRow: ResourceRow = {
        ...body,
        documentFilename: resFile?.name ?? (documentId === resDocumentId ? resDocumentFilename : body.documentFilename),
      }
      setResources((current) =>
        resId ? current.map((item) => (item.id === nextRow.id ? { ...item, ...nextRow } : item)) : [nextRow, ...current],
      )
      resetResourceForm()
      setFieldErrors({})
      setMessage(status === "archived" ? "Resource archived." : "Resource saved.")
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Could not save resource")
    }
  }

  const updateResourceStatus = async (row: ResourceRow, status: "draft" | "published" | "archived") => {
    setError("")
    setMessage("")
    const response = await fetch("/api/resources", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "status", id: row.id, status }),
    })
    if (!response.ok) {
      setError("Could not update resource")
      return
    }
    setResources((current) => current.map((item) => (item.id === row.id ? { ...item, status } : item)))
    setMessage(`Resource marked ${status}.`)
  }

  const resetAnnouncementForm = () => {
    setAnnId("")
    setAnnTitle("")
    setAnnBody("")
    setAnnAudience("all")
    setAnnLink("")
    setAnnStatus("published")
  }

  const saveAnnouncement = async (
    status = annStatus,
    row?: Pick<AnnouncementRow, "id" | "title" | "body" | "audience" | "linkUrl">,
  ) => {
    setError("")
    setMessage("")
    const title = row?.title ?? annTitle
    const bodyText = row?.body ?? annBody
    const audience = row?.audience ?? annAudience
    const linkUrl = row ? row.linkUrl ?? "" : annLink
    const id = row?.id ?? annId
    if (!row) {
      const nextErrors: Record<string, string> = {}
      if (!title.trim()) nextErrors.annTitle = "Headline is required."
      if (!bodyText.trim()) nextErrors.annBody = "Message is required."
      setFieldErrors(nextErrors)
      if (Object.keys(nextErrors).length) {
        setError("Complete the required announcement fields.")
        return
      }
    }
    const response = await fetch("/api/content", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        kind: "announcement",
        id: id || undefined,
        title,
        body: bodyText,
        audience,
        linkUrl: linkUrl || undefined,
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
    if (!row) resetAnnouncementForm()
    setFieldErrors({})
    setMessage(status === "archived" ? "Announcement archived." : "Announcement saved.")
  }

  const resetPageForm = () => {
    setPageId("")
    setPageSlug("")
    setPageTitle("")
    setPageBody("")
    setPageStatus("published")
  }

  const loadPage = (row: PageRow) => {
    setPageId(row.id)
    setPageSlug(row.slug)
    setPageTitle(row.title)
    setPageBody(row.body)
    setPageStatus(row.status === "draft" || row.status === "archived" ? row.status : "published")
    setFieldErrors({})
    setError("")
    setMessage("")
  }

  const savePage = async (status = pageStatus, row?: PageRow) => {
    setError("")
    setMessage("")
    const slug = row?.slug ?? pageSlug
    const title = row?.title ?? pageTitle
    const bodyText = row?.body ?? pageBody
    const id = row?.id ?? pageId
    if (!row) {
      const nextErrors: Record<string, string> = {}
      if (!slug.trim()) nextErrors.pageSlug = "Slug is required."
      if (!title.trim()) nextErrors.pageTitle = "Title is required."
      if (!bodyText.trim()) nextErrors.pageBody = "Content is required."
      setFieldErrors(nextErrors)
      if (Object.keys(nextErrors).length) {
        setError("Complete the required page fields.")
        return
      }
    }
    const response = await fetch("/api/content", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        kind: "page",
        id: id || undefined,
        slug,
        title,
        body: bodyText,
        status,
      }),
    })
    const body = (await response.json()) as PageRow & { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not save page")
      return
    }
    setPages((current) =>
      id || current.some((item) => item.id === body.id || item.slug === body.slug)
        ? current.map((item) => (item.id === body.id || item.slug === body.slug ? body : item))
        : [body, ...current],
    )
    if (!row) resetPageForm()
    setFieldErrors({})
    setMessage(status === "archived" ? "Page archived." : "Page saved.")
  }

  const categorySelect = (
    id: string,
    value: string,
    onChange: (value: string) => void,
    options: CategoryOption[],
    hint: string,
  ) => (
    <Field id={id} label="Category" hint={hint}>
      <Select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">No category</option>
        {options.map((option) => (
          <option key={option.slug} value={option.slug}>
            {option.name}
          </option>
        ))}
      </Select>
    </Field>
  )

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
            <h2 className="text-base font-semibold text-[var(--color-heading)]">
              {evId ? "Edit event" : "Publish new event"}
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <Field id="ev-title" label="Event title" required error={fieldErrors.evTitle}>
                <Input id="ev-title" value={evTitle} required onChange={(e) => setEvTitle(e.target.value)} />
              </Field>
              <Field id="ev-date" label="Start date & time" required error={fieldErrors.evDate}>
                <Input id="ev-date" type="datetime-local" value={evDate} required onChange={(e) => setEvDate(e.target.value)} />
              </Field>
              <Field id="ev-end" label="End date & time" hint="Optional. Shown on the event detail page.">
                <Input id="ev-end" type="datetime-local" value={evEnd} onChange={(e) => setEvEnd(e.target.value)} />
              </Field>
              <Field id="ev-mode" label="Mode" hint="In person or online." required>
                <Select id="ev-mode" value={evMode} required onChange={(e) => setEvMode(e.target.value)}>
                  <option value="in_person">In person</option>
                  <option value="online">Online</option>
                </Select>
              </Field>
              <Field id="ev-loc" label="Location" required error={fieldErrors.evLocation}>
                <Input id="ev-loc" value={evLocation} required onChange={(e) => setEvLocation(e.target.value)} />
              </Field>
              <Field id="ev-link" label="Meeting or registration link" hint="Optional URL for online sessions or external signup.">
                <Input id="ev-link" value={evLink} onChange={(e) => setEvLink(e.target.value)} />
              </Field>
              {categorySelect(
                "ev-cat",
                evCategory,
                setEvCategory,
                eventCategories,
                "From the managed event category list.",
              )}
              <Field id="ev-org" label="Organiser" required error={fieldErrors.evOrganiser}>
                <Input id="ev-org" value={evOrganiser} required onChange={(e) => setEvOrganiser(e.target.value)} />
              </Field>
              <Field id="ev-summary" label="Summary after the event" hint="Optional notes shown once the event has finished.">
                <Input id="ev-summary" value={evSummary} onChange={(e) => setEvSummary(e.target.value)} />
              </Field>
              <Field id="ev-recording" label="Recording URL" hint="Optional. Shown on past event cards.">
                <Input id="ev-recording" value={evRecording} onChange={(e) => setEvRecording(e.target.value)} />
              </Field>
              <Field id="ev-status" label="Status" hint="Draft stays hidden. Published appears on the public site." required>
                <Select id="ev-status" value={evStatus} required onChange={(e) => setEvStatus(e.target.value)}>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="archived">Archived</option>
                </Select>
              </Field>
            </div>
            <Field id="ev-desc" label="Description" required error={fieldErrors.evDesc}>
              <Textarea id="ev-desc" value={evDesc} required onChange={(e) => setEvDesc(e.target.value)} />
            </Field>
            {evId ? <EventImageManager eventId={evId} /> : <p className="type-help">Save the event first, then add up to 3 images.</p>}
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={() => void saveEvent()}>
                {evId ? "Save event" : "Publish event"}
              </Button>
              {evId ? (
                <Button type="button" variant="secondary" onClick={resetEventForm}>
                  Cancel edit
                </Button>
              ) : null}
            </div>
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
                    <Button type="button" variant="secondary" onClick={() => loadEvent(row)}>
                      Edit
                    </Button>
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
              <Field id="res-title" label="Title" required error={fieldErrors.resTitle}>
                <Input id="res-title" value={resTitle} required onChange={(e) => setResTitle(e.target.value)} />
              </Field>
              {categorySelect(
                "res-cat",
                resCategory,
                setResCategory,
                resourceCategories,
                "From the managed resource category list. Use cv-template for CV templates.",
              )}
              <Field id="res-kind" label="Kind" hint="Document, video, or external link." required>
                <Select id="res-kind" value={resKind} required onChange={(e) => setResKind(e.target.value)}>
                  <option value="document">Document</option>
                  <option value="video">Video</option>
                  <option value="link">Link</option>
                </Select>
              </Field>
              {resKind === "video" ? (
                <>
                  <Field id="res-speaker" label="Speaker" hint="Optional. Shown on the video card.">
                    <Input id="res-speaker" value={resSpeaker} onChange={(e) => setResSpeaker(e.target.value)} />
                  </Field>
                  <Field id="res-duration" label="Duration" hint="Optional. Example: 12 min.">
                    <Input id="res-duration" value={resDuration} onChange={(e) => setResDuration(e.target.value)} />
                  </Field>
                  <Field id="res-thumb" label="Thumbnail URL" hint="Optional image URL used when the video cannot embed.">
                    <Input id="res-thumb" value={resThumbnail} onChange={(e) => setResThumbnail(e.target.value)} />
                  </Field>
                </>
              ) : null}
              <Field
                id="res-url"
                label={resKind === "video" ? "Video URL" : "External link"}
                hint={resKind === "document" ? "Optional if you upload a file." : "Required for this kind."}
                required={resKind !== "document"}
                error={fieldErrors.resUrl}
              >
                <Input
                  id="res-url"
                  placeholder="https://..."
                  value={resUrl}
                  required={resKind !== "document"}
                  onChange={(e) => setResUrl(e.target.value)}
                />
              </Field>
              {resKind === "document" ? (
                <Field
                  id="res-file"
                  label="File"
                  hint="Upload a PDF or Word file. Replacing the file updates the download."
                  required={!resDocumentId}
                  error={fieldErrors.resFile}
                >
                  <FileUpload
                    id="res-file"
                    accept=".pdf,.docx,application/pdf"
                    required={!resDocumentId}
                    showEmptyHint={false}
                    current={
                      resDocumentId && !resFile
                        ? { id: resDocumentId, filename: resDocumentFilename || "Attached file" }
                        : null
                    }
                    onFileChange={(file) => {
                      setResFile(file)
                      if (file) setResDocumentFilename(file.name)
                    }}
                  />
                </Field>
              ) : null}
              <Field id="res-status" label="Status" hint="Only published items appear on the public resources page." required>
                <Select id="res-status" value={resStatus} required onChange={(e) => setResStatus(e.target.value)}>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </Select>
              </Field>
            </div>
            <Field id="res-desc" label="Description" required error={fieldErrors.resDesc}>
              <Textarea id="res-desc" value={resDesc} required onChange={(e) => setResDesc(e.target.value)} />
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

          <Table headers={["Title", "Kind", "Category", "Link / file", "Status", "Actions"]}>
            {resources.map((row) => (
              <tr key={row.id} className="border-t border-[var(--color-border)]">
                <td className="px-3 py-3 font-medium text-[var(--color-heading)]">{row.title}</td>
                <td className="px-3 py-3 text-sm">{row.kind ?? "document"}</td>
                <td className="px-3 py-3 text-sm">{row.categorySlug ?? "—"}</td>
                <td className="px-3 py-3 text-xs text-[var(--color-muted-foreground)]">
                  {row.externalUrl ?? row.documentFilename ?? (row.documentId ? "File" : "—")}
                </td>
                <td className="px-3 py-3">
                  <StatusBadge status={row.status} />
                </td>
                <td className="px-3 py-3">
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="secondary" onClick={() => loadResource(row)}>
                      Edit
                    </Button>
                    {row.status !== "archived" ? (
                      <Button type="button" variant="secondary" onClick={() => void updateResourceStatus(row, "archived")}>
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
              <Field id="ann-title" label="Headline" required error={fieldErrors.annTitle}>
                <Input id="ann-title" value={annTitle} required onChange={(e) => setAnnTitle(e.target.value)} />
              </Field>
              <Field id="ann-aud" label="Audience" hint="Who can see this notice on dashboards and the public site." required>
                <Select id="ann-aud" value={annAudience} required onChange={(e) => setAnnAudience(e.target.value)}>
                  <option value="all">Everyone, including the public site</option>
                  <option value="public">Public site only</option>
                  <option value="student">Students</option>
                  <option value="alumni">Alumni</option>
                  <option value="employer">Employers</option>
                  <option value="counsellor">Counsellors</option>
                </Select>
              </Field>
              <Field id="ann-link" label="Optional link" hint="Shown as “Read more” under the notice.">
                <Input id="ann-link" placeholder="https://..." value={annLink} onChange={(e) => setAnnLink(e.target.value)} />
              </Field>
              <Field id="ann-status" label="Status" required>
                <Select id="ann-status" value={annStatus} required onChange={(e) => setAnnStatus(e.target.value)}>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </Select>
              </Field>
            </div>
            <Field id="ann-body" label="Message" required error={fieldErrors.annBody}>
              <Textarea id="ann-body" value={annBody} required onChange={(e) => setAnnBody(e.target.value)} />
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
                        setAnnLink(row.linkUrl ?? "")
                        setAnnStatus(row.status === "draft" || row.status === "archived" ? row.status : "published")
                      }}
                    >
                      Edit
                    </Button>
                    {row.status !== "archived" ? (
                      <Button type="button" variant="secondary" onClick={() => void saveAnnouncement("archived", row)}>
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
        <div className="space-y-6">
          <section className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
            <h2 className="text-base font-semibold text-[var(--color-heading)]">
              {pageId ? "Edit informational page" : "Create informational page"}
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <Field id="page-slug" label="Page slug" hint="Used in /pages/your-slug. Keep it short and stable." required error={fieldErrors.pageSlug}>
                <Input id="page-slug" value={pageSlug} required onChange={(e) => setPageSlug(e.target.value)} />
              </Field>
              <Field id="page-title" label="Page title" required error={fieldErrors.pageTitle}>
                <Input id="page-title" value={pageTitle} required onChange={(e) => setPageTitle(e.target.value)} />
              </Field>
              <Field id="page-status" label="Status" hint="Only published pages are public." required>
                <Select id="page-status" value={pageStatus} required onChange={(e) => setPageStatus(e.target.value)}>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </Select>
              </Field>
            </div>
            <Field id="page-body" label="Page content" hint="Markdown is supported." required error={fieldErrors.pageBody}>
              <Textarea id="page-body" rows={6} value={pageBody} required onChange={(e) => setPageBody(e.target.value)} />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={() => void savePage()}>
                {pageId ? "Save page" : "Publish page"}
              </Button>
              {pageId ? (
                <Button type="button" variant="secondary" onClick={resetPageForm}>
                  Cancel edit
                </Button>
              ) : null}
            </div>
          </section>

          <Table headers={["Title", "Slug", "Status", "Actions"]}>
            {pages.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-3 py-6 text-center type-help">
                  No CMS pages yet.
                </td>
              </tr>
            ) : (
              pages.map((row) => (
                <tr key={row.id} className="border-t border-[var(--color-border)]">
                  <td className="px-3 py-3 font-medium text-[var(--color-heading)]">{row.title}</td>
                  <td className="px-3 py-3 font-mono text-xs">{row.slug}</td>
                  <td className="px-3 py-3">
                    <StatusBadge status={row.status} />
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" variant="secondary" onClick={() => loadPage(row)}>
                        Edit
                      </Button>
                      {row.status !== "archived" ? (
                        <Button type="button" variant="secondary" onClick={() => void savePage("archived", row)}>
                          Archive
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </Table>
        </div>
      ) : null}
    </div>
  )
}
