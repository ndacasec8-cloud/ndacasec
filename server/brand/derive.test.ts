import { describe, expect, it } from "vitest"
import { darkenHex, footerHeadingColour, readableText, resolveAutoColours, surfaceForText } from "@/server/brand/derive"
import { defaultOverlayDocument, mergeOverlayDocument } from "@/server/customiser/document"
import { applyPublishedHeaderFallback } from "@/server/brand/tokens"
import { contrastRatio } from "@/server/customiser/validate"

const channels = (hex: string) => {
  const value = hex.replace("#", "")
  return [0, 2, 4].map((index) => Number.parseInt(value.slice(index, index + 2), 16))
}

describe("automatic dependent colours", () => {
  it("darkens a blue primary without turning it green", () => {
    const darker = darkenHex("#3687b0", 18)
    const [r, g, b] = channels(darker)
    expect(b).toBeGreaterThan(g)
    expect(b).toBeGreaterThan(r)
    expect(darker).not.toBe("#065f52")
    expect(contrastRatio("#FFFFFF", darker)).toBeGreaterThan(contrastRatio("#FFFFFF", "#3687b0"))
  })

  it("chooses white or dark text for WCAG AA contrast", () => {
    expect(readableText("#123456")).toBe("#FFFFFF")
    expect(readableText("#f4f1ea")).toBe("#1F2937")
    const surface = surfaceForText("#3687b0")
    expect(contrastRatio(surface.text, surface.background)).toBeGreaterThanOrEqual(4.5)
  })

  it("migrates a published overlay with no Auto map so green dark colours follow the blue primary", () => {
    const raw = {
      theme: {
        primary: "#3687b0",
        primaryDark: "#065f52",
        headerBackground: "#3687b0",
        headerText: "#FFFFFF",
        headerActiveBackground: "#065f52",
        headerActiveText: "#FFFFFF",
        headerButtonBackground: "#065f52",
        headerButtonText: "#FFFFFF",
      },
    }
    const merged = mergeOverlayDocument(defaultOverlayDocument(), raw)
    const resolved = applyPublishedHeaderFallback(merged, raw)
    expect(resolved.theme.colourAuto.primaryDark).toBe(true)
    expect(resolved.theme.primaryDark).not.toBe("#065f52")
    expect(resolved.theme.headerActiveBackground).not.toBe("#065f52")
    expect(resolved.theme.headerButtonBackground).not.toBe("#065f52")
    const [, g, b] = channels(resolved.theme.headerButtonBackground)
    expect(b).toBeGreaterThan(g)
    expect(resolved.theme.headerHoverBackground).not.toBe(resolved.theme.headerActiveBackground)
  })

  it("keeps a manual dependent colour after Auto is turned off", () => {
    const document = resolveAutoColours(defaultOverlayDocument())
    document.theme.primary = "#3687b0"
    document.theme.colourAuto.primaryDark = false
    document.theme.primaryDark = "#112233"
    const resolved = resolveAutoColours(document, document)
    expect(resolved.theme.primaryDark).toBe("#112233")
    expect(resolved.theme.headerButtonBackground).toBe("#112233")
  })

  it("keeps footer headings at WCAG AA against the footer background", () => {
    const document = resolveAutoColours(defaultOverlayDocument())
    expect(contrastRatio(document.theme.footerHeading, document.theme.footer)).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(footerHeadingColour(document.theme.footer, document.theme.footerMuted), document.theme.footer)).toBeGreaterThanOrEqual(4.5)

    const lightFooter = "#f8fafc"
    const lightHeading = footerHeadingColour(lightFooter, "#334155")
    expect(contrastRatio(lightHeading, lightFooter)).toBeGreaterThanOrEqual(4.5)

    const weakText = footerHeadingColour("#0f172a", "#1e293b")
    expect(contrastRatio(weakText, "#0f172a")).toBeGreaterThanOrEqual(4.5)
  })
})
