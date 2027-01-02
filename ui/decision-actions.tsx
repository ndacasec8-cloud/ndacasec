"use client"

import { useRef, useState, type FormEvent, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Select, Textarea } from "@/ui/field"
import { useToast } from "@/ui/toast"

export type DecisionAction = {
  key: string
  label: string
  icon?: ReactNode
  tone?: "primary" | "secondary" | "danger"
  title: string
  effect: string
  confirmLabel: string
  endpoint: string
  method?: "PATCH" | "POST" | "DELETE"
  body?: Record<string, unknown>
  reason?: { required: boolean; hint: string }
  choice?: { name: string; label: string; options: { value: string; label: string }[] }
  done: string
}

const REASON_LIMIT = 500

export const DecisionActions = ({
  actions,
  onDone,
}: {
  actions: DecisionAction[]
  onDone?: (message: string) => void
}) => {
  const router = useRouter()
  const toast = useToast()
  const dialog = useRef<HTMLDialogElement>(null)
  const notice = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState<DecisionAction | null>(null)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [reasonError, setReasonError] = useState("")
  const [busy, setBusy] = useState(false)

  const open = (action: DecisionAction) => {
    setActive(action)
    setError("")
    setReasonError("")
    setMessage("")
    dialog.current?.showModal()
  }

  const finish = (text: string) => {
    dialog.current?.close()
    toast("success", text)
    if (onDone) {
      onDone(text)
    } else {
      setMessage(text)
      requestAnimationFrame(() => notice.current?.focus())
    }
    router.refresh()
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!active || busy) return
    const form = new FormData(event.currentTarget)
    const reason = String(form.get("reason") ?? "").trim()
    if (active.reason?.required && !reason) {
      setReasonError("Type a reason before you continue.")
      event.currentTarget.querySelector("textarea")?.focus()
      return
    }
    setBusy(true)
    setError("")
    setReasonError("")
    try {
      const response = await fetch(active.endpoint, {
        method: active.method ?? "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...active.body,
          ...(reason ? { reason } : {}),
          ...(active.choice ? { [active.choice.name]: form.get(active.choice.name) } : {}),
        }),
      })
      const payload = (await response.json().catch(() => ({}))) as { error?: string }
      if (!response.ok) {
        setError(payload.error ?? "This could not be saved. Try again.")
        return
      }
      finish(active.done)
    } catch {
      setError("The portal could not be reached. Check your connection and try again.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      {message ? (
        <div ref={notice} tabIndex={-1}>
          <Alert tone="success">{message}</Alert>
        </div>
      ) : null}
      {actions.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {actions.map((action) => (
            <Button
              key={action.key}
              type="button"
              variant={action.tone === "danger" ? "danger" : action.tone === "primary" ? "primary" : "secondary"}
              className="gap-2 text-sm"
              onClick={() => open(action)}
            >
              {action.icon}
              {action.label}
            </Button>
          ))}
        </div>
      ) : null}
      <dialog
        ref={dialog}
        aria-labelledby="decision-title"
        aria-describedby="decision-effect"
        onClose={() => setActive(null)}
        onCancel={(event) => {
          if (busy) event.preventDefault()
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-0 text-[var(--color-heading)] shadow-xl backdrop:bg-black/50"
      >
        {active ? (
          <form key={active.key} onSubmit={submit} className="space-y-4 p-5 sm:p-6" noValidate>
            <h2 id="decision-title" className="text-xl font-semibold">{active.title}</h2>
            <p id="decision-effect" className="type-help">{active.effect}</p>
            {active.choice ? (
              <Field id="decision-choice" label={active.choice.label}>
                <Select id="decision-choice" name={active.choice.name}>
                  {active.choice.options.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </Select>
              </Field>
            ) : null}
            {active.reason ? (
              <Field
                id="decision-reason"
                label={active.reason.required ? "Reason (required)" : "Reason (optional)"}
                error={reasonError}
              >
                <p id="decision-reason-hint" className="mb-1.5 type-help">{active.reason.hint}</p>
                <Textarea
                  id="decision-reason"
                  name="reason"
                  maxLength={REASON_LIMIT}
                  required={active.reason.required}
                  onChange={() => setReasonError("")}
                  aria-invalid={Boolean(reasonError)}
                  aria-describedby={`decision-reason-hint${reasonError ? " decision-reason-error" : ""}`}
                />
              </Field>
            ) : null}
            {error ? <Alert tone="error">{error}</Alert> : null}
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="secondary" disabled={busy} onClick={() => dialog.current?.close()}>
                Cancel
              </Button>
              <Button type="submit" variant={active.tone === "danger" ? "danger" : "primary"} loading={busy}>
                {active.confirmLabel}
              </Button>
            </div>
          </form>
        ) : null}
      </dialog>
    </div>
  )
}
