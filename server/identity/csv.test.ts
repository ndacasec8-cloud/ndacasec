import { describe, expect, it } from "vitest"
import { parseCsv, normaliseMatric, normaliseName } from "./csv"

describe("csv parser", () => {
  it("parses headers and quoted commas", () => {
    const rows = parseCsv('matric_number,full_name\nNDA001,"Ada, Lovelace"\n')
    expect(rows).toEqual([{ matric_number: "NDA001", full_name: "Ada, Lovelace" }])
  })

  it("normalises matric and name for matching", () => {
    expect(normaliseMatric(" nda001 ")).toBe("NDA001")
    expect(normaliseName("  Ada   Lovelace ")).toBe("ada lovelace")
  })
})
