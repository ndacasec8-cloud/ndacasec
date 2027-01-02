import { readFile } from "node:fs/promises"
import path from "node:path"
import { describe, expect, it } from "vitest"

const CHROME = [
  "ui/public-header.tsx",
  "ui/public-footer.tsx",
  "ui/public-shell.tsx",
  "ui/dashboard-frame.tsx",
  "ui/auth-shell.tsx",
  "ui/page-banner.tsx",
  "ui/brand-logo.tsx",
  "ui/role-shell.tsx",
]

const PALETTE = /\b(?:bg|text|border|from|via|to|ring|outline|decoration|fill|stroke|accent|divide)-(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|gray|slate|zinc|neutral|stone)-\d{2,3}\b/
const HEX = /#[0-9A-Fa-f]{3,8}\b/
const HARD_SURFACE = /\b(?:bg|text|border)-(?:white|black)(?:\/\d+)?\b/

describe("chrome colours", () => {
  it("keeps public and dashboard chrome on theme tokens", async () => {
    const offenders: string[] = []
    for (const file of CHROME) {
      const text = await readFile(path.join(process.cwd(), file), "utf8")
      if (PALETTE.test(text) || HEX.test(text) || HARD_SURFACE.test(text) || /emerald|teal-|green-/.test(text)) offenders.push(file)
    }
    expect(offenders).toEqual([])
  })
})
