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

const ordered = (template: string, sections: Sections) => {
  const entries = Object.entries(sections)
  if (template === "modern") {
    return [...entries.filter(([key]) => key === "skills"), ...entries.filter(([key]) => key !== "skills")]
  }
  return entries
}

export const CvPreview = ({
  title,
  template,
  sections,
}: {
  title: string
  template: string
  sections: Sections
}) => {
  const compact = template === "compact"
  const modern = template === "modern"
  return (
    <article
      className={`rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] ${
        compact ? "p-3" : "p-6"
      } ${modern ? "border-l-8 border-l-[var(--color-primary)]" : ""}`}
    >
      <p className="type-help">Preview · {template}</p>
      <h2 className={`mt-1 font-semibold ${compact ? "text-lg" : "text-3xl"} ${template === "classic" ? "text-center" : ""}`}>
        {title}
      </h2>
      {ordered(template, sections).map(([key, value]) => {
        const items = lines(value)
        if (items.length === 0) return null
        return (
          <section key={key} className={compact ? "mt-2" : "mt-5"}>
            <h3
              className={`font-semibold capitalize ${
                modern ? "text-[var(--color-primary)]" : ""
              } ${template === "classic" ? "border-b border-[var(--color-border)] pb-1" : ""}`}
            >
              {key}
            </h3>
            <ul className={`mt-1 ${compact ? "space-y-0 text-xs" : "space-y-1 text-sm"}`}>
              {items.map((item, index) => (
                <li key={`${key}-${index}`}>{item}</li>
              ))}
            </ul>
          </section>
        )
      })}
    </article>
  )
}
