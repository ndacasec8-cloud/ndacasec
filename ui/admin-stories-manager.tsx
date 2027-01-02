"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select, Textarea } from "@/ui/field"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

export type StoryRow = {
  id: string
  quote: string
  attribution: string
  consent: boolean
  status: string
}

type StoryStatus = "draft" | "published" | "archived"

const asStoryStatus = (value: string): StoryStatus =>
  value === "published" || value === "archived" ? value : "draft"

export const AdminStoriesManager = ({ initialStories }: { initialStories: StoryRow[] }) => {
  const [stories, setStories] = useState(initialStories)
  const [id, setId] = useState("")
  const [quote, setQuote] = useState("")
  const [attribution, setAttribution] = useState("")
  const [consent, setConsent] = useState(false)
  const [status, setStatus] = useState<StoryStatus>("draft")
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [fieldErrors, setFieldErrors] = useState<{ quote?: string; attribution?: string; consent?: string }>({})

  const resetForm = () => {
    setId("")
    setQuote("")
    setAttribution("")
    setConsent(false)
    setStatus("draft")
    setFieldErrors({})
  }

  const loadStory = (row: StoryRow) => {
    setId(row.id)
    setQuote(row.quote)
    setAttribution(row.attribution)
    setConsent(row.consent)
    setStatus(asStoryStatus(row.status))
    setFieldErrors({})
    setError("")
    setMessage("")
  }

  const saveStory = async (nextStatus = status, row?: StoryRow) => {
    setError("")
    setMessage("")
    const nextQuote = (row?.quote ?? quote).trim()
    const nextAttribution = (row?.attribution ?? attribution).trim()
    const nextConsent = row ? row.consent : consent
    const nextErrors: { quote?: string; attribution?: string; consent?: string } = {}
    if (!nextQuote) nextErrors.quote = "Quote is required."
    if (!nextAttribution) nextErrors.attribution = "Attribution is required."
    if (nextStatus === "published" && !nextConsent) {
      nextErrors.consent = "Consent is required to publish a story."
    }
    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setError("Fill in the required story fields.")
      return
    }
    const storyId = row?.id ?? id
    const response = await fetch("/api/admin/stories", {
      method: storyId ? "PATCH" : "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        id: storyId || undefined,
        quote: nextQuote,
        attribution: nextAttribution,
        consent: nextConsent,
        status: nextStatus,
      }),
    })
    const payload = (await response.json()) as StoryRow & { error?: string }
    if (!response.ok) {
      setError(payload.error ?? "Could not save story")
      return
    }
    setStories((current) =>
      storyId ? current.map((item) => (item.id === payload.id ? payload : item)) : [payload, ...current],
    )
    resetForm()
    setMessage(nextStatus === "archived" ? "Story archived." : "Story saved.")
  }

  return (
    <div className="space-y-6">
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}

      <section className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
        <h2 className="text-base font-semibold text-[var(--color-heading)]">
          {id ? "Edit success story" : "Add success story"}
        </h2>
        <Field id="story-quote" label="Quote" hint="Shown on the Alumni Connect page." error={fieldErrors.quote}>
          <Textarea
            id="story-quote"
            rows={4}
            value={quote}
            required
            aria-required="true"
            onChange={(event) => setQuote(event.target.value)}
          />
        </Field>
        <div className="grid gap-4 md:grid-cols-2">
          <Field
            id="story-attribution"
            label="Attribution"
            hint="Name, role, or year shown under the quote."
            error={fieldErrors.attribution}
          >
            <Input
              id="story-attribution"
              value={attribution}
              required
              aria-required="true"
              onChange={(event) => setAttribution(event.target.value)}
            />
          </Field>
          <Field
            id="story-status"
            label="Status"
            hint="Only published stories with consent appear on Alumni Connect."
          >
            <Select
              id="story-status"
              value={status}
              required
              aria-required="true"
              onChange={(event) => setStatus(asStoryStatus(event.target.value))}
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </Select>
          </Field>
        </div>
        <label className="flex min-h-11 items-center gap-2 text-sm text-[var(--color-foreground)]">
          <input
            id="story-consent"
            type="checkbox"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
          />
          The person consented to publish this story
        </label>
        {fieldErrors.consent ? (
          <p id="story-consent-error" className="text-xs text-[var(--color-destructive)]" role="alert">
            {fieldErrors.consent}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => void saveStory()}>
            {id ? "Save story" : "Add story"}
          </Button>
          {id ? (
            <Button type="button" variant="secondary" onClick={resetForm}>
              Cancel edit
            </Button>
          ) : null}
        </div>
      </section>

      <Table headers={["Quote", "Attribution", "Consent", "Status", "Actions"]}>
        {stories.length === 0 ? (
          <tr>
            <td colSpan={5} className="px-3 py-6 text-center type-help">
              No success stories yet.
            </td>
          </tr>
        ) : (
          stories.map((row) => (
            <tr key={row.id} className="border-t border-[var(--color-border)]">
              <td className="max-w-sm px-3 py-3 text-sm">{row.quote}</td>
              <td className="px-3 py-3 text-sm">{row.attribution}</td>
              <td className="px-3 py-3 text-sm">{row.consent ? "Yes" : "No"}</td>
              <td className="px-3 py-3">
                <StatusBadge status={row.status} />
              </td>
              <td className="px-3 py-3">
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="secondary" onClick={() => loadStory(row)}>
                    Edit
                  </Button>
                  {row.status !== "archived" ? (
                    <Button type="button" variant="secondary" onClick={() => void saveStory("archived", row)}>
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
  )
}
