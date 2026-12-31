import { describe, expect, it } from "vitest"
import { detectFileKind, kindMatchesContentType } from "./signatures"

describe("file signatures", () => {
  it("detects PDF magic bytes", () => {
    const bytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d])
    expect(detectFileKind(bytes)).toBe("pdf")
    expect(kindMatchesContentType("pdf", "application/pdf")).toBe(true)
  })

  it("rejects HTML pretending to be a PDF", () => {
    const bytes = new TextEncoder().encode("<html></html>")
    expect(detectFileKind(bytes)).toBe("unknown")
  })

  it("detects PNG magic bytes", () => {
    const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    expect(detectFileKind(bytes)).toBe("png")
  })
})
