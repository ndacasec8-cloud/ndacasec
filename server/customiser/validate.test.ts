import { describe, expect, it } from "vitest"
import { defaultOverlayDocument } from "@/server/customiser/document"
import {
  contrastRatio,
  contrastWarnings,
  parseOverlayDocument,
  sanitiseCss,
  sanitiseText,
} from "@/server/customiser/validate"

describe("customiser validation", () => {
  it("accepts the school default document", () => {
    expect(parseOverlayDocument(defaultOverlayDocument()).identity.shortName.length).toBeGreaterThan(0)
  })

  it("rejects script injection in custom CSS", () => {
    expect(() => sanitiseCss("body{background:url(javascript:alert(1))}")).toThrow("blocked")
    expect(() => sanitiseCss("@import url('https://evil.example/x.css');")).toThrow("blocked")
  })

  it("strips HTML from legal copy", () => {
    expect(sanitiseText("Hello <script>alert(1)</script>")).toBe("Hello alert(1)")
  })

  it("warns when contrast is below WCAG AA", () => {
    const document = defaultOverlayDocument()
    document.theme.primary = "#eeeeee"
    expect(contrastRatio("#FFFFFF", "#eeeeee")).toBeLessThan(4.5)
    expect(contrastWarnings(document).length).toBeGreaterThan(0)
  })
})
