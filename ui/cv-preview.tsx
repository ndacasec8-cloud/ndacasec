type Sections = Record<string, unknown>

const lines = (value: unknown): string[] => {
  if (value == null) return []
  if (typeof value === "string") return value.split("\n").filter(Boolean)
  if (Array.isArray(value)) return value.flatMap((item) => lines(item))
  if (typeof value === "object") {
    return Object.values(value as Record<string, unknown>)
      .map((item) => (typeof item === "string" ? item : ""))
      .filter(Boolean)
  }
  return [String(value)]
}

export const CvPreview = ({
  title,
  template,
  sections,
}: {
  title: string
  template: string
  sections: Sections
}) => (
  <article className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-5">
    <p className="type-help">Preview · {template}</p>
    <h2 className="mt-1 text-2xl font-semibold">{title}</h2>
    {Object.entries(sections).map(([key, value]) => {
      const items = lines(value)
      if (items.length === 0) return null
      return (
        <section key={key} className="mt-4">
          <h3 className="font-semibold capitalize">{key}</h3>
          <ul className="mt-1 space-y-1 text-sm">
            {items.map((item, index) => (
              <li key={`${key}-${index}`}>{item}</li>
            ))}
          </ul>
        </section>
      )
    })}
  </article>
)
