import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import { describe, expect, it } from "vitest"

const CORE_DIRS = ["app", "server", "modules", "ui", "db"]
const FORBIDDEN = [
  /CASEC/,
  /Career Services Centre/,
  /University, Nigeria/,
  /#0F6B4C/i,
  /#097969/i,
  /#065f52/i,
  /#1a1a2e/i,
  /#1a2e4a/i,
  /#0f172a/i,
]

const walk = async (directory: string): Promise<string[]> => {
  const entries = await readdir(directory, { withFileTypes: true })
  const files: string[] = []
  for (const entry of entries) {
    const full = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      files.push(...(await walk(full)))
    } else if (/\.(ts|tsx|css|sql)$/.test(entry.name) && !entry.name.endsWith(".test.ts")) {
      files.push(full)
    }
  }
  return files
}

describe("core school literals", () => {
  it("keeps school names and campus colours out of core files", async () => {
    const files = (
      await Promise.all(CORE_DIRS.map((directory) => walk(path.join(process.cwd(), directory))))
    ).flat()
    const offenders: string[] = []
    for (const file of files) {
      const text = await readFile(file, "utf8")
      if (FORBIDDEN.some((pattern) => pattern.test(text))) {
        offenders.push(path.relative(process.cwd(), file))
      }
    }
    expect(offenders).toEqual([])
  })
})
