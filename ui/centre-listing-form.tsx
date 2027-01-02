"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select, Textarea } from "@/ui/field"

export const CentreListingForm = ({ categories }: { categories: { slug: string; name: string }[] }) => {
  const router = useRouter()
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    setBusy(true)
    const form = new FormData(event.currentTarget)
    const deadline = String(form.get("deadline") ?? "")
    const response = await fetch("/api/admin/opportunities", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        categorySlug: String(form.get("categorySlug") ?? ""),
        title: String(form.get("title") ?? ""),
        description: String(form.get("description") ?? ""),
        requirements: String(form.get("requirements") ?? ""),
        qualifications: String(form.get("qualifications") ?? ""),
        location: String(form.get("location") ?? ""),
        applicationInstructions: String(form.get("applicationInstructions") ?? ""),
        salaryText: String(form.get("salaryText") ?? "") || undefined,
        deadline: deadline ? new Date(deadline).toISOString() : "",
      }),
    })
    const body = (await response.json()) as { id?: string; error?: string }
    setBusy(false)
    if (!response.ok || !body.id) {
      setError(body.error ?? "The opportunity could not be published")
      return
    }
    router.push(`/admin/opportunities/${body.id}`)
    router.refresh()
  }

  return (
    <form className="grid max-w-2xl gap-4" onSubmit={(event) => void submit(event)}>
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field id="title" label="Title">
        <Input id="title" name="title" required />
      </Field>
      <Field id="categorySlug" label="Type">
        <Select id="categorySlug" name="categorySlug" defaultValue={categories[0]?.slug ?? ""} required>
          {categories.map((category) => (
            <option key={category.slug} value={category.slug}>{category.name}</option>
          ))}
        </Select>
      </Field>
      <Field id="description" label="Description">
        <Textarea id="description" name="description" required />
      </Field>
      <Field id="requirements" label="Requirements">
        <Textarea id="requirements" name="requirements" required />
      </Field>
      <Field id="qualifications" label="Qualifications">
        <Textarea id="qualifications" name="qualifications" required />
      </Field>
      <Field id="location" label="Location">
        <Input id="location" name="location" required />
      </Field>
      <Field id="salaryText" label="Pay" hint="Optional. Leave blank if you do not want to show pay.">
        <Input id="salaryText" name="salaryText" />
      </Field>
      <Field id="applicationInstructions" label="How to apply">
        <Textarea id="applicationInstructions" name="applicationInstructions" required />
      </Field>
      <Field id="deadline" label="Application deadline">
        <Input id="deadline" name="deadline" type="datetime-local" required />
      </Field>
      <Button type="submit" disabled={busy}>{busy ? "Publishing…" : "Publish opportunity"}</Button>
    </form>
  )
}
