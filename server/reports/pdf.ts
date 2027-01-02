const escapePdf = (value: string) =>
  value.replaceAll("\\", "\\\\").replaceAll("(", "\\(").replaceAll(")", "\\)")

const wrap = (value: string, width: number) => {
  const text = value.length === 0 ? " " : value
  const parts: string[] = []
  for (let index = 0; index < text.length; index += width) {
    parts.push(text.slice(index, index + width))
  }
  return parts
}

const formatLagos = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date)
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? ""
  return `${get("day")} ${get("month")} ${get("year")} ${get("hour")}:${get("minute")} Africa/Lagos`
}

export const renderReportPdf = (input: {
  centreName: string
  title: string
  filters: string[]
  headers: string[]
  rows: string[][]
  total: number
}): Uint8Array => {
  const headerLines = [
    input.centreName,
    input.title,
    `Generated: ${formatLagos()}`,
    `Matching records: ${input.total}`,
    ...(input.filters.length ? ["Filters:", ...input.filters.map((item) => `- ${item}`)] : ["Filters: none"]),
    "",
  ]
  const tableLines: string[] = []
  if (input.headers.length) {
    tableLines.push(input.headers.join(" | "))
    tableLines.push("-".repeat(Math.min(90, Math.max(20, input.headers.join(" | ").length))))
  }
  for (const row of input.rows) {
    tableLines.push(row.map((cell) => cell || "—").join(" | "))
  }
  if (input.rows.length === 0) tableLines.push("No rows match these filters.")

  const allLines = [...headerLines, ...tableLines].flatMap((line) => wrap(line, 95))
  const linesPerPage = 46
  const pages: string[][] = []
  for (let index = 0; index < allLines.length; index += linesPerPage) {
    pages.push(allLines.slice(index, index + linesPerPage))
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
    const content = [
      `BT /F1 10 Tf 40 760 Td (${escapePdf(`${input.centreName} · page ${index + 1} of ${pages.length}`)}) Tj ET`,
      ...pageLines.map(
        (line, lineIndex) => `BT /F1 10 Tf 40 ${730 - lineIndex * 14} Td (${escapePdf(line)}) Tj ET`,
      ),
    ].join("\n")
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
