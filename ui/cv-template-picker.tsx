"use client"

import { Button } from "@/ui/button"

const TEMPLATES = [
  { id: "classic", label: "Classic", hint: "Clear headings and a traditional order." },
  { id: "compact", label: "Compact", hint: "Fits more detail on fewer pages." },
  { id: "modern", label: "Modern", hint: "A shorter summary with skills first." },
] as const

export const CvTemplatePicker = ({
  value,
  onChange,
}: {
  value: string
  onChange: (template: string) => void
}) => (
  <fieldset className="grid gap-3 md:grid-cols-3">
    <legend className="mb-2 font-semibold">Choose a template</legend>
    {TEMPLATES.map((template) => (
      <button
        key={template.id}
        type="button"
        onClick={() => onChange(template.id)}
        className={`rounded-[var(--radius)] border p-4 text-left ${
          value === template.id
            ? "border-[var(--color-primary)] bg-[var(--color-muted)]"
            : "border-[var(--color-border)] bg-[var(--color-card)]"
        }`}
      >
        <p className="font-semibold">{template.label}</p>
        <p className="mt-1 type-help">{template.hint}</p>
      </button>
    ))}
    <Button type="button" className="sr-only">
      Selected {value}
    </Button>
  </fieldset>
)
