"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Textarea } from "@/ui/field"

export const MentorshipRequestForm = ({ mentorAccountId }: { mentorAccountId: string }) => {
  const router = useRouter()
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    const form = new FormData(event.currentTarget)
    const response = await fetch("/api/mentorship", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        mentorAccountId,
        goal: String(form.get("goal") ?? ""),
        message: String(form.get("message") ?? ""),
      }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "The mentorship request could not be sent")
      return
    }
    setMessage("Request sent.")
    router.refresh()
  }
  return (
    <form className="mt-3 grid gap-2" onSubmit={(event) => void submit(event)}>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field id={`goal-${mentorAccountId}`} label="Goal">
        <Input id={`goal-${mentorAccountId}`} name="goal" required />
      </Field>
      <Field id={`message-${mentorAccountId}`} label="Message">
        <Textarea id={`message-${mentorAccountId}`} name="message" required />
      </Field>
      <Button type="submit">Request mentorship</Button>
    </form>
  )
}
