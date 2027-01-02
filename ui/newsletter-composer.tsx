"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Textarea } from "@/ui/field"
import { Markdown } from "@/ui/markdown"

export const NewsletterComposer = ({
  issueId,
  initialSubject = "",
  initialBody = "",
}: {
  issueId?: string
  initialSubject?: string
  initialBody?: string
}) => {
  const [id, setId] = useState(issueId)
  const [subject, setSubject] = useState(initialSubject)
  const [body, setBody] = useState(initialBody)
  const [preview, setPreview] = useState(false)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")

  const save = async () => {
    const response = await fetch("/api/admin/newsletter", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "save", id, subject, body }),
    })
    const payload = (await response.json()) as { id?: string; error?: string }
    if (!response.ok) throw new Error(payload.error ?? "Could not save")
    if (payload.id) setId(payload.id)
    return payload.id ?? id
  }

  const run = async (action: "save" | "test" | "send") => {
    setError("")
    setMessage("")
    if (!subject.trim() || !body.trim()) {
      setError("Enter a subject and a body before saving or sending.")
      return
    }
    try {
      const savedId = action === "save" ? await save() : id ?? (await save())
      if (action === "save") {
        setMessage("Draft saved.")
        return
      }
      const response = await fetch("/api/admin/newsletter", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, id: savedId }),
      })
      const payload = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(payload.error ?? "Could not send")
      setMessage(action === "test" ? "Test email queued to your address." : "Newsletter queued for confirmed subscribers.")
    } catch (runError) {
      setError(runError instanceof Error ? runError.message : "Could not save")
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-3">
        {error ? <Alert tone="error">{error}</Alert> : null}
        {message ? <Alert tone="success">{message}</Alert> : null}
        <Field id="nl-subject" label="Subject" required>
          <Input id="nl-subject" value={subject} required onChange={(event) => setSubject(event.target.value)} />
        </Field>
        <Field id="nl-body" label="Body (markdown)" required hint="Use markdown for headings, lists, and links. The preview shows the formatted message.">
          <Textarea id="nl-body" value={body} required onChange={(event) => setBody(event.target.value)} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => void run("save")}>
            Save draft
          </Button>
          <Button type="button" variant="secondary" onClick={() => setPreview((value) => !value)}>
            Preview
          </Button>
          <Button type="button" variant="secondary" onClick={() => void run("test")}>
            Test-send to me
          </Button>
          <Button type="button" onClick={() => void run("send")}>
            Send to subscribers
          </Button>
        </div>
      </div>
      {preview ? <Markdown source={`# ${subject}\n\n${body}`} /> : null}
    </div>
  )
}
