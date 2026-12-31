const escapePdf = (value: string) =>
  value.replaceAll("\\", "\\\\").replaceAll("(", "\\(").replaceAll(")", "\\)")

export const renderCvPdf = (input: {
  title: string
  template: string
  sections: Record<string, unknown>
}): Uint8Array => {
  const lines = [
    input.title,
    `Template: ${input.template}`,
    "",
    ...Object.entries(input.sections).flatMap(([key, value]) => [
      key,
      typeof value === "string" ? value : JSON.stringify(value),
      "",
    ]),
  ]
  const content = lines
    .map((line, index) => `BT /F1 12 Tf 50 ${760 - index * 16} Td (${escapePdf(line).slice(0, 90)}) Tj ET`)
    .join("\n")
  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj",
    `4 0 obj << /Length ${content.length} >> stream\n${content}\nendstream endobj`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
  ]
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
  const xref = [
    "xref",
    "0 6",
    "0000000000 65535 f ",
    ...offsets.slice(1).map((value) => `${String(value).padStart(10, "0")} 00000 n `),
    "trailer << /Size 6 /Root 1 0 R >>",
    "startxref",
    String(xrefStart),
    "%%EOF",
  ].join("\n")
  return new TextEncoder().encode(`%PDF-1.4\n${body}${xref}\n`)
}
