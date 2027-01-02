"use client"

import { useState, type FormEvent } from "react"

export const NewsletterForm = ({
  supportEmail,
  preview = false,
}: {
  supportEmail: string
  preview?: boolean
}) => {
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (preview) return
    setMessage("")
    setError("")
    const form = new FormData(event.currentTarget)
    setBusy(true)
    const response = await fetch("/api/newsletter", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: String(form.get("email") ?? ""),
        consent: form.get("consent") === "on",
        website: String(form.get("website") ?? ""),
      }),
    })
    const body = (await response.json()) as { error?: string; message?: string }
    setBusy(false)
    if (!response.ok) {
      setError(body.error ?? "The subscription could not be saved")
      return
    }
    setMessage(body.message ?? "Check your email to confirm the subscription.")
    event.currentTarget.reset()
  }

  return (
    <form className="flex flex-col gap-2" onSubmit={(event) => void submit(event)}>
      <label className="text-sm text-[var(--color-footer-muted)]" htmlFor="newsletter-email">Email address</label>
      <input
        id="newsletter-email"
        name="email"
        type="email"
        required
        autoComplete="email"
        className="min-h-11 rounded border border-[var(--color-footer-muted)] bg-[var(--color-footer)] px-3 py-2 text-sm text-[var(--color-footer-muted)]"
      />
      <label className="flex items-start gap-2 text-xs leading-5 text-[var(--color-footer-muted)]">
        <input id="newsletter-consent" name="consent" type="checkbox" required className="mt-1" />
        <span>I agree to receive career updates at this address. I can unsubscribe from the email.</span>
      </label>
      <div className="hidden" aria-hidden="true">
        <label htmlFor="newsletter-website">Website</label>
        <input id="newsletter-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <button
        type="submit"
        disabled={busy || preview}
        className="min-h-11 rounded bg-[var(--color-primary)] px-3 py-2 text-sm font-semibold text-[var(--color-on-primary)] hover:bg-[var(--color-button-hover)] disabled:opacity-70"
      >
        {busy ? "Sending…" : "Subscribe"}
      </button>
      {message ? <p className="text-sm text-[var(--color-footer-muted)]" role="status">{message}</p> : null}
      {error ? <p className="text-sm text-[var(--color-footer-muted)]" role="alert">{error}</p> : null}
      <p className="sr-only">Questions go to {supportEmail}.</p>
    </form>
  )
}
