export type CsvRow = Record<string, string>

const splitLine = (line: string): string[] => {
  const cells: string[] = []
  let current = ""
  let quoted = false
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index]
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        current += '"'
        index += 1
      } else {
        quoted = !quoted
      }
      continue
    }
    if (char === "," && !quoted) {
      cells.push(current.trim())
      current = ""
      continue
    }
    current += char
  }
  cells.push(current.trim())
  return cells
}

export const parseCsv = (text: string): CsvRow[] => {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  if (lines.length === 0) {
    return []
  }
  const headers = splitLine(lines[0] ?? "").map((header) => header.toLowerCase())
  return lines.slice(1).map((line) => {
    const cells = splitLine(line)
    const row: CsvRow = {}
    headers.forEach((header, index) => {
      row[header] = cells[index] ?? ""
    })
    return row
  })
}

export const STUDENT_TEMPLATE =
  "matric_number,full_name,faculty,department,level,programme,email\n"

export const ALUMNI_TEMPLATE =
  "matric_number,full_name,graduation_year,faculty,department,programme,email\n"

export const normaliseName = (value: string): string =>
  value.trim().toLowerCase().replace(/\s+/g, " ")

export const normaliseMatric = (value: string): string => value.trim().toUpperCase()
