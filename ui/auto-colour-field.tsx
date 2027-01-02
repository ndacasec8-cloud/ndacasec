"use client"

import { Field, Input } from "@/ui/field"

export const AutoColourField = ({
  id,
  label,
  value,
  auto,
  onAuto,
  onValue,
}: {
  id: string
  label: string
  value: string
  auto: boolean
  onAuto: (next: boolean) => void
  onValue: (next: string) => void
}) => (
  <Field id={id} label={label}>
    <label className="mb-2 flex min-h-11 items-center gap-2 text-sm text-[var(--color-foreground)]">
      <input
        type="checkbox"
        checked={auto}
        onChange={(event) => onAuto(event.target.checked)}
      />
      Auto
    </label>
    {auto ? (
      <p className="flex min-h-11 items-center gap-2 type-help">
        <span className="inline-block h-8 w-8 rounded border border-[var(--color-border)]" style={{ background: value }} aria-hidden="true" />
        <span>{value}</span>
      </p>
    ) : (
      <div className="flex gap-2">
        <input
          aria-label={`${label} colour picker`}
          type="color"
          value={/^#[0-9A-Fa-f]{6}$/.test(value) ? value : "#000000"}
          onChange={(event) => onValue(event.target.value)}
          className="h-11 w-14 rounded border border-[var(--color-border)]"
        />
        <Input id={id} value={value} onChange={(event) => onValue(event.target.value)} />
      </div>
    )}
  </Field>
)
