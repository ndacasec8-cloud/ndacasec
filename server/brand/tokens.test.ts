import { describe, expect, it } from "vitest"
import { defaultOverlayDocument } from "@/server/customiser/document"
import { applyPublishedHeaderFallback, headerTokenCss, headerTokens } from "@/server/brand/tokens"
import { legacyPatchToDocument, mergeOverlayDocument } from "@/server/customiser/document"
import { resolveAutoColours } from "@/server/brand/derive"

describe("header colour tokens", () => {
  it("defaults the header from the primary colour", () => {
    const theme = resolveAutoColours(defaultOverlayDocument()).theme
    expect(headerTokens(theme).background).not.toBe("#065f52")
    expect(theme.headerBackground).toBeTruthy()
    expect(headerTokens(theme).buttonBackground).toBe(theme.primaryDark)
    expect(headerTokenCss(theme)).toContain("--color-header-hover:")
  })

  it("maps edited tokens onto header CSS variables", () => {
    const theme = {
      ...defaultOverlayDocument().theme,
      headerBackground: "#112233",
      headerText: "#fefefe",
      headerHoverBackground: "#223344",
      headerHoverText: "#ffffff",
      headerActiveBackground: "#445566",
      headerActiveText: "#ffffff",
      headerButtonBackground: "#778899",
      headerButtonText: "#101010",
    }
    expect(headerTokenCss(theme)).toContain("--color-header:#112233")
    expect(headerTokenCss(theme)).toContain("--color-header-button:#778899")
    expect(headerTokenCss(theme)).not.toContain("--color-primary:")
  })

  it("fills missing header tokens from the published overlay primary", () => {
    const raw = {
      identity: { centreName: "Centre" },
      theme: { primary: "#3687b0", primaryDark: "#245f80" },
    }
    const merged = mergeOverlayDocument(defaultOverlayDocument(), raw)
    const resolved = applyPublishedHeaderFallback(merged, raw)
    expect(resolved.theme.headerBackground.toLowerCase()).not.toBe("#065f52")
    expect(resolved.theme.primaryDark).not.toBe("#245f80")
    expect(resolved.theme.headerButtonBackground).toBe(resolved.theme.primaryDark)
    expect(resolved.identity.faviconBackground).toBe("#3687b0")
  })

  it("does not keep pre-release header tokens that clash with the primary colour", () => {
    const raw = {
      theme: {
        primary: "#3687b0",
        primaryDark: "#065f52",
        headerBackground: "#112233",
        headerText: "#fefefe",
        headerActiveBackground: "#065f52",
        headerActiveText: "#ffffff",
        headerButtonBackground: "#065f52",
        headerButtonText: "#101010",
      },
    }
    const merged = mergeOverlayDocument(defaultOverlayDocument(), raw)
    const resolved = applyPublishedHeaderFallback(merged, raw)
    expect(resolved.theme.headerBackground).not.toBe("#112233")
    expect(resolved.theme.headerButtonBackground).not.toBe("#065f52")
  })

  it("keeps header tokens when Auto was turned off after this release", () => {
    const raw = {
      theme: {
        primary: "#3687b0",
        headerBackground: "#112233",
        headerText: "#fefefe",
        colourAuto: {
          ...defaultOverlayDocument().theme.colourAuto,
          headerBackground: false,
          headerText: false,
        },
      },
    }
    const merged = mergeOverlayDocument(defaultOverlayDocument(), raw)
    const resolved = applyPublishedHeaderFallback(merged, raw)
    expect(resolved.theme.headerBackground).toBe("#112233")
    expect(resolved.theme.headerText).toBe("#fefefe")
  })

  it("uses a legacy primary colour when the stored overlay has no theme block", () => {
    const raw = legacyPatchToDocument({ primaryColor: "#3687b0" })
    const merged = mergeOverlayDocument(defaultOverlayDocument(), raw)
    const resolved = applyPublishedHeaderFallback(merged, raw)
    expect(resolved.theme.primary).toBe("#3687b0")
    expect(resolved.theme.headerBackground).not.toBe("#065f52")
    expect(resolved.theme.primary).toBe("#3687b0")
  })
})
