const escapePdf = (value: string) =>
  value.replaceAll("\\", "\\\\").replaceAll("(", "\\(").replaceAll(")", "\\)")

const LINE_WIDTH = 90
const LINES_PER_PAGE = 42

const wrapLine = (value: string) => {
  const text = value.length === 0 ? " " : value
  const parts: string[] = []
  for (let index = 0; index < text.length; index += LINE_WIDTH) {
    parts.push(text.slice(index, index + LINE_WIDTH))
  }
  return parts
}

const formatEntry = (value: unknown): string[] => {
  if (value == null) return []
  if (typeof value === "string") return value.split("\n")
  if (Array.isArray(value)) return value.flatMap((item) => formatEntry(item))
  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item != null && String(item).trim())
      .map(([key, item]) => `${key}: ${typeof item === "string" ? item : JSON.stringify(item)}`)
  }
  return [String(value)]
}

const sectionLines = (value: unknown) => {
  const lines = formatEntry(value)
  return lines.length ? lines : [" "]
}

export const renderCvPdf = (input: {
  title: string
  template: string
  sections: Record<string, unknown>
}): Uint8Array => {
  const sections = Object.entries(input.sections)
  const ordered =
    input.template === "modern"
      ? [...sections.filter(([key]) => key === "skills"), ...sections.filter(([key]) => key !== "skills")]
      : sections
  const heading =
    input.template === "classic"
      ? [input.title.toUpperCase(), "Classic CV", ""]
      : input.template === "compact"
        ? [input.title, "Compact CV"]
        : [input.title, "Modern CV", "Skills first", ""]
  const lines = [
    ...heading,
    ...ordered.flatMap(([key, value]) => [
      input.template === "classic" ? key.toUpperCase() : key,
      ...sectionLines(value),
      input.template === "compact" ? "" : "",
    ]),
  ].flatMap((line) => wrapLine(input.template === "compact" && line.length > 70 ? line : line))

  const pages: string[][] = []
  for (let index = 0; index < lines.length; index += LINES_PER_PAGE) {
    pages.push(lines.slice(index, index + LINES_PER_PAGE))
  }
  if (pages.length === 0) pages.push([" "])

  const fontId = 3
  const pageIds = pages.map((_, index) => 4 + index * 2)
  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    `2 0 obj << /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >> endobj`,
    `3 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj`,
  ]
  pages.forEach((pageLines, index) => {
    const pageId = pageIds[index]
    const contentId = pageId + 1
    const size = input.template === "compact" ? 9 : input.template === "modern" ? 11 : 12
    const leading = input.template === "compact" ? 12 : 16
    const left = input.template === "modern" ? 64 : 50
    const content = pageLines
      .map((line, lineIndex) => `BT /F1 ${size} Tf ${left} ${760 - lineIndex * leading} Td (${escapePdf(line)}) Tj ET`)
      .join("\n")
    objects.push(
      `${pageId} 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${contentId} 0 R /Resources << /Font << /F1 ${fontId} 0 R >> >> >> endobj`,
    )
    objects.push(`${contentId} 0 obj << /Length ${content.length} >> stream\n${content}\nendstream endobj`)
  })

  let offset = 9
  const offsets = [0]
  const body = objects
    .map((object) => {
      offsets.push(offset)
      const chunk = `${object}\n`
      offset += chunk.length
      return chunk
    })
    .join("")
  const xrefStart = offset
  const size = objects.length + 1
  const xref = [
    "xref",
    `0 ${size}`,
    "0000000000 65535 f ",
    ...offsets.slice(1).map((value) => `${String(value).padStart(10, "0")} 00000 n `),
    `trailer << /Size ${size} /Root 1 0 R >>`,
    "startxref",
    String(xrefStart),
    "%%EOF",
  ].join("\n")
  return new TextEncoder().encode(`%PDF-1.4\n${body}${xref}\n`)
}
