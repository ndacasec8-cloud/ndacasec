"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Mail, Send, X } from "lucide-react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { DecisionActions } from "@/ui/decision-actions"
import { EmptyState } from "@/ui/empty-state"
import { Field, Input, Select } from "@/ui/field"
import { SectionCard } from "@/ui/section-card"

const ENDPOINT = "/api/admin/invitations"

type Invitation = {
  id: string
  email: string
  role: string
  roleName: string
  sentBy: string
  sentOn: string
  expiresOn: string
  canManage: boolean
}

export const StaffInvitations = ({
  roles,
  invitations,
}: {
  roles: { value: string; label: string }[]
  invitations: Invitation[]
}) => {
  const router = useRouter()
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const invite = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const email = String(data.get("email")).trim()
    setBusy(true)
    setMessage("")
    setError("")
    try {
      const response = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, role: data.get("role") }),
      })
      const payload = (await response.json().catch(() => ({}))) as { error?: string }
      if (!response.ok) {
        setError(payload.error ?? "The invitation could not be sent. Try again.")
        return
      }
      setMessage(`Invitation sent to ${email}.`)
      form.reset()
      router.refresh()
    } catch {
      setError("The portal could not be reached. Check your connection and try again.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <SectionCard title="New invitation">
        <form onSubmit={invite} className="max-w-xl space-y-4">
          <Field id="invite-email" label="Work email">
            <Input id="invite-email" name="email" type="email" autoComplete="off" required />
          </Field>
          <Field id="invite-role" label="Role">
            <Select id="invite-role" name="role" required>
              {roles.map((role) => (
                <option key={role.value} value={role.value}>{role.label}</option>
              ))}
            </Select>
          </Field>
          <Button type="submit" disabled={busy} className="gap-2">
            <Send size={18} aria-hidden="true" />
            {busy ? "Sending…" : "Send invitation"}
          </Button>
        </form>
      </SectionCard>
      <section aria-labelledby="waiting-title" className="space-y-3">
        <h2 id="waiting-title" className="text-base font-semibold text-[var(--color-heading)]">Waiting to be accepted</h2>
        {invitations.length === 0 ? (
          <EmptyState icon={<Mail size={28} aria-hidden="true" />} title="No invitations are waiting" />
        ) : (
          <ul className="divide-y divide-[var(--color-border)] rounded border border-[var(--color-border)] bg-[var(--color-card)]">
            {invitations.map((invitation) => (
              <li key={invitation.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold text-[var(--color-heading)]">{invitation.email}</p>
                  <p className="type-help">{invitation.roleName}</p>
                  <p className="type-help">
                    Sent by {invitation.sentBy} on {invitation.sentOn}. The link works until {invitation.expiresOn}.
                  </p>
                </div>
                {invitation.canManage ? (
                  <DecisionActions
                    onDone={setMessage}
                    actions={[
                      {
                        key: "resend",
                        label: "Send again",
                        icon: <Send size={18} aria-hidden="true" />,
                        title: `Send a new link to ${invitation.email}?`,
                        effect: "They receive a new email that works for 7 days. The link in the earlier email stops working.",
                        confirmLabel: "Send again",
                        endpoint: ENDPOINT,
                        method: "POST",
                        body: { email: invitation.email, role: invitation.role },
                        done: `A new invitation was sent to ${invitation.email}.`,
                      },
                      {
                        key: "cancel",
                        label: "Cancel invitation",
                        icon: <X size={18} aria-hidden="true" />,
                        tone: "danger",
                        title: `Cancel the invitation for ${invitation.email}?`,
                        effect: "The link in their email stops working. You can invite them again later.",
                        confirmLabel: "Cancel invitation",
                        endpoint: `${ENDPOINT}/${invitation.id}`,
                        method: "DELETE",
                        done: `The invitation for ${invitation.email} was cancelled.`,
                      },
                    ]}
                  />
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
