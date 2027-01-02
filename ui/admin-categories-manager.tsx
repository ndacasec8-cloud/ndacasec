"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select } from "@/ui/field"
import { Table } from "@/ui/table"

const CORE_STATUSES = [
  ["submitted", "Submitted"],
  ["under_review", "Under review"],
  ["shortlisted", "Shortlisted"],
  ["interview_scheduled", "Interview scheduled"],
  ["selected", "Selected"],
  ["rejected", "Rejected"],
  ["withdrawn", "Withdrawn"],
] as const

type CategoryRow = {
  id: string
  name: string
  slug: string
  kind: string
  active: boolean
}

export const AdminCategoriesManager = ({
  initialCategories,
  initialStatusLabels,
}: {
  initialCategories: CategoryRow[]
  initialStatusLabels: Record<string, string>
}) => {
  const [categories, setCategories] = useState(initialCategories)
  const [name, setName] = useState("")
  const [slug, setSlug] = useState("")
  const [kind, setKind] = useState<"opportunity" | "resource" | "event">("opportunity")
  const [labels, setLabels] = useState<Record<string, string>>(() => ({
    ...Object.fromEntries(CORE_STATUSES),
    ...initialStatusLabels,
  }))
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [fieldError, setFieldError] = useState("")

  const addCategory = async () => {
    setError("")
    setMessage("")
    setFieldError("")
    if (!name.trim()) {
      setFieldError("Category name is required.")
      return
    }
    const cleanSlug = (slug || name).trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
    const response = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: name.trim(), slug: cleanSlug, kind }),
    })
    const body = (await response.json()) as CategoryRow & { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not add category")
      return
    }
    setCategories((current) => [
      ...current,
      { id: body.id, name: body.name, slug: body.slug, kind: body.kind, active: body.active },
    ])
    setName("")
    setSlug("")
    setMessage("Category added.")
  }

  const updateCategory = async (category: CategoryRow, next: { name?: string; active?: boolean }) => {
    setError("")
    setMessage("")
    const response = await fetch("/api/admin/categories", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: category.id, ...next }),
    })
    const body = (await response.json()) as CategoryRow & { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not update category")
      return
    }
    setCategories((current) =>
      current.map((row) => (row.id === category.id ? { ...row, name: body.name, active: body.active } : row)),
    )
    setMessage(next.active === false ? "Category retired." : "Category updated.")
  }

  const saveLabels = async () => {
    setError("")
    setMessage("")
    const response = await fetch("/api/admin/categories", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ statusLabels: labels }),
    })
    const body = (await response.json()) as { error?: string }
    if (!response.ok) {
      setError(body.error ?? "Could not save status labels")
      return
    }
    setMessage("Application status labels saved.")
  }

  return (
    <div className="space-y-8">
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}

      <section className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
        <h2 className="text-base font-semibold text-[var(--color-heading)]">Managed categories</h2>
        <div className="grid gap-3 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end">
          <Field id="cat-name" label="Category name" required error={fieldError}>
            <Input
              id="cat-name"
              placeholder="e.g. Graduate Trainee"
              value={name}
              required
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field id="cat-slug" label="Slug" hint="Optional. Generated from the name when left blank.">
            <Input id="cat-slug" placeholder="graduate-trainee" value={slug} onChange={(e) => setSlug(e.target.value)} />
          </Field>
          <Field id="cat-kind" label="Used for" hint="Opportunity, resource, or event forms." required>
            <Select
              id="cat-kind"
              value={kind}
              required
              onChange={(e) => setKind(e.target.value as "opportunity" | "resource" | "event")}
            >
              <option value="opportunity">Opportunities</option>
              <option value="resource">Resources</option>
              <option value="event">Events</option>
            </Select>
          </Field>
          <Button type="button" onClick={() => void addCategory()}>
            Add category
          </Button>
        </div>

        <Table headers={["Name", "Slug", "Used for", "Status", "Actions"]}>
          {categories.map((cat) => (
            <tr key={cat.id} className="border-t border-[var(--color-border)]">
              <td className="px-3 py-2">
                <Input
                  aria-label={`Name for ${cat.slug}`}
                  defaultValue={cat.name}
                  onBlur={(event) => {
                    const next = event.target.value.trim()
                    if (next && next !== cat.name) void updateCategory(cat, { name: next })
                  }}
                />
              </td>
              <td className="px-3 py-2 font-mono text-xs text-[var(--color-muted-foreground)]">{cat.slug}</td>
              <td className="px-3 py-2 text-sm capitalize">{cat.kind}</td>
              <td className="px-3 py-2 text-sm text-[var(--color-foreground)]">{cat.active ? "In use" : "Retired"}</td>
              <td className="px-3 py-2">
                <Button type="button" variant="secondary" onClick={() => void updateCategory(cat, { active: !cat.active })}>
                  {cat.active ? "Retire" : "Restore"}
                </Button>
              </td>
            </tr>
          ))}
        </Table>
      </section>

      <section className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
        <div>
          <h2 className="text-base font-semibold text-[var(--color-heading)]">Application status labels</h2>
          <p className="type-help">Customise campus display labels while keeping core workflow states intact.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {CORE_STATUSES.map(([key]) => (
            <Field key={key} id={`status-${key}`} label={`Core state: ${key}`}>
              <Input
                id={`status-${key}`}
                value={labels[key] ?? ""}
                onChange={(e) => setLabels((current) => ({ ...current, [key]: e.target.value }))}
              />
            </Field>
          ))}
        </div>
        <Button type="button" onClick={() => void saveLabels()}>
          Save status labels
        </Button>
      </section>
    </div>
  )
}
