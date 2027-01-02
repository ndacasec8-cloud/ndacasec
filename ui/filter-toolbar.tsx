"use client"

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react"
import { useRouter } from "next/navigation"
import { Filter, Search, X } from "lucide-react"
import { Button, IconButton } from "@/ui/button"
import { Field, Input, Select } from "@/ui/field"
import { buildHref } from "@/ui/query"

export type FilterToolbarField = {
  key: string
  label: string
  type: "select" | "text" | "date"
  options?: { value: string; label: string }[]
  optionsBy?: { key: string; groups: Record<string, { value: string; label: string }[]> }
  placeholder?: string
  emptyLabel: string
  formatValue?: (value: string) => string
}

export type FilterToolbarProps = {
  path: string
  searchPlaceholder: string
  searchKey?: string
  values: Record<string, string | undefined>
  fields: FilterToolbarField[]
  preserve?: Record<string, string | number | undefined>
  resultCount: number
  resultLabel?: string
}

const nonEmpty = (value: string | undefined) => Boolean(value && value.trim())

export const FilterToolbar = ({
  path,
  searchPlaceholder,
  searchKey = "query",
  values,
  fields,
  preserve,
  resultCount,
  resultLabel = "records",
}: FilterToolbarProps) => {
  const router = useRouter()
  const panelId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const valuesKey = JSON.stringify(values)
  const [search, setSearch] = useState(values[searchKey] ?? "")
  const [draft, setDraft] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((field) => [field.key, values[field.key] ?? ""])),
  )
  const [syncedKey, setSyncedKey] = useState(valuesKey)
  if (syncedKey !== valuesKey) {
    setSyncedKey(valuesKey)
    setSearch(values[searchKey] ?? "")
    setDraft(Object.fromEntries(fields.map((field) => [field.key, values[field.key] ?? ""])))
  }

  useEffect(() => {
    if (!open) return
    const panel = panelRef.current
    const focusable = panel?.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    )
    focusable?.[0]?.focus()

    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node
      if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) return
      setOpen(false)
    }
    document.addEventListener("mousedown", onPointer)
    return () => document.removeEventListener("mousedown", onPointer)
  }, [open])

  const navigate = (next: Record<string, string | undefined>) => {
    const params: Record<string, string | number | undefined> = { ...preserve }
    for (const [key, value] of Object.entries(next)) {
      if (nonEmpty(value)) params[key] = value
    }
    router.push(buildHref(path, params))
  }

  const currentParams = () => {
    const next: Record<string, string | undefined> = { [searchKey]: search.trim() || undefined }
    for (const field of fields) next[field.key] = values[field.key]
    return next
  }

  const onSearchSubmit = (event: FormEvent) => {
    event.preventDefault()
    navigate({ ...currentParams(), [searchKey]: search.trim() || undefined })
  }

  const applyDraft = (event: FormEvent) => {
    event.preventDefault()
    const next: Record<string, string | undefined> = { [searchKey]: search.trim() || undefined }
    for (const field of fields) next[field.key] = draft[field.key]?.trim() || undefined
    setOpen(false)
    navigate(next)
  }

  const resetDraft = () => {
    setDraft(Object.fromEntries(fields.map((field) => [field.key, ""])))
  }

  const cancelPanel = () => {
    setDraft(Object.fromEntries(fields.map((field) => [field.key, values[field.key] ?? ""])))
    setOpen(false)
    triggerRef.current?.focus()
  }

  const clearAll = () => {
    setSearch("")
    setDraft(Object.fromEntries(fields.map((field) => [field.key, ""])))
    setOpen(false)
    navigate({})
  }

  const clearKey = (key: string) => {
    if (key === searchKey) {
      setSearch("")
      navigate({ ...currentParams(), [searchKey]: undefined })
      return
    }
    navigate({ ...currentParams(), [key]: undefined })
  }

  const onPanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault()
      setOpen(false)
      triggerRef.current?.focus()
      return
    }
    if (event.key !== "Tab" || !panelRef.current) return
    const focusable = [
      ...panelRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      ),
    ].filter((node) => !node.hasAttribute("disabled"))
    if (focusable.length === 0) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const activeFilterCount = fields.filter((field) => nonEmpty(values[field.key])).length
  const chips: { key: string; label: string }[] = []
  if (nonEmpty(values[searchKey])) {
    chips.push({ key: searchKey, label: `Search: ${values[searchKey]}` })
  }
  for (const field of fields) {
    const value = values[field.key]
    if (!nonEmpty(value)) continue
    const shown = field.formatValue?.(value!) ?? field.options?.find((option) => option.value === value)?.label ?? value
    chips.push({ key: field.key, label: `${field.label}: ${shown}` })
  }

  const panel: ReactNode = (
    <div
      id={panelId}
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-label="Advanced filters"
      className="mt-3 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-sm md:absolute md:right-0 md:z-20 md:mt-2 md:w-[min(100%,28rem)] md:shadow-lg"
      onKeyDown={onPanelKeyDown}
    >
      <form className="space-y-4" onSubmit={applyDraft}>
        <div className="grid gap-3 sm:grid-cols-2">
          {fields.map((field) => (
            <Field key={field.key} id={`filter-${field.key}`} label={field.label}>
              {field.type === "select" ? (
                <Select
                  id={`filter-${field.key}`}
                  value={draft[field.key] ?? ""}
                  onChange={(event) => {
                    const value = event.target.value
                    setDraft((current) => {
                      const next = { ...current, [field.key]: value }
                      for (const other of fields) {
                        if (other.optionsBy?.key !== field.key) continue
                        const allowed = value ? other.optionsBy.groups[value] ?? [] : other.options ?? []
                        if (next[other.key] && !allowed.some((option) => option.value === next[other.key])) {
                          next[other.key] = ""
                        }
                      }
                      return next
                    })
                  }}
                >
                  <option value="">{field.emptyLabel}</option>
                  {(field.optionsBy && draft[field.optionsBy.key]
                    ? field.optionsBy.groups[draft[field.optionsBy.key]] ?? []
                    : field.options
                  )?.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              ) : (
                <Input
                  id={`filter-${field.key}`}
                  type={field.type === "date" ? "date" : "text"}
                  placeholder={field.placeholder}
                  value={draft[field.key] ?? ""}
                  onChange={(event) => setDraft((current) => ({ ...current, [field.key]: event.target.value }))}
                />
              )}
            </Field>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit">Apply filters</Button>
          <Button type="button" variant="secondary" onClick={resetDraft}>
            Reset
          </Button>
          <Button type="button" variant="ghost" onClick={cancelPanel}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  )

  return (
    <div className="mb-5 space-y-3">
      <div className="relative rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <form className="relative min-w-0 flex-1" role="search" onSubmit={onSearchSubmit}>
            <Search
              size={16}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--color-muted-foreground)]"
              aria-hidden="true"
            />
            <Input
              id="filter-toolbar-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="pr-11 pl-9"
            />
            {search ? (
              <IconButton
                label="Clear search"
                variant="ghost"
                className="absolute top-1/2 right-1 min-h-9 min-w-9 -translate-y-1/2"
                onClick={() => {
                  setSearch("")
                  navigate({ ...currentParams(), [searchKey]: undefined })
                }}
              >
                <X size={14} aria-hidden="true" />
              </IconButton>
            ) : null}
          </form>
          {fields.length > 0 ? (
            <div className="relative shrink-0">
              <button
                ref={triggerRef}
                type="button"
                className="ui-button ui-button-secondary gap-2"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpen((current) => !current)}
              >
                <Filter size={16} aria-hidden="true" />
                Filters
                {activeFilterCount > 0 ? (
                  <span className="rounded-full bg-[var(--color-primary)] px-2 py-0.5 text-xs text-[var(--color-on-primary)]">
                    {activeFilterCount}
                  </span>
                ) : null}
              </button>
              {open ? <div className="hidden md:block">{panel}</div> : null}
            </div>
          ) : null}
        </div>
        {fields.length > 0 && open ? <div className="md:hidden">{panel}</div> : null}
      </div>

      {chips.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {chips.map((chip) => (
            <span
              key={`${chip.key}-${chip.label}`}
              className="inline-flex min-h-9 items-center gap-1 rounded-full border border-[var(--color-border)] bg-[var(--color-muted)] px-3 text-xs font-medium text-[var(--color-heading)]"
            >
              {chip.label}
              <IconButton
                label={`Remove ${chip.label}`}
                variant="ghost"
                className="min-h-7 min-w-7"
                onClick={() => clearKey(chip.key)}
              >
                <X size={12} aria-hidden="true" />
              </IconButton>
            </span>
          ))}
          <Button type="button" variant="ghost" className="text-sm" onClick={clearAll}>
            Clear all
          </Button>
        </div>
      ) : null}

      <p className="type-help">
        Showing {resultCount} {resultLabel}
      </p>
    </div>
  )
}
