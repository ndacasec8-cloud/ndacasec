import { describe, expect, it } from "vitest"
import { defaultOverlayDocument } from "@/server/customiser/document"
import { applyPublishedHeaderFallback, headerTokenCss, headerTokens } from "@/server/brand/tokens"
import { legacyPatchToDocument, mergeOverlayDocument } from "@/server/customiser/document"
import { schoolTheme } from "@/school/theme"

describe("header colour tokens", () => {
  it("defaults the header to the current primary colours", () => {
    const theme = defaultOverlayDocument().theme
    expect(headerTokens(theme)).toEqual({
      background: schoolTheme.colors.primary,
      text: schoolTheme.colors.onPrimary,
      activeBackground: schoolTheme.colors.primaryDark,
      activeText: schoolTheme.colors.onPrimary,
      buttonBackground: schoolTheme.colors.primaryDark,
      buttonText: schoolTheme.colors.onPrimary,
    })
  })

  it("maps edited tokens onto header CSS variables", () => {
    const theme = {
      ...defaultOverlayDocument().theme,
      headerBackground: "#112233",
      headerText: "#fefefe",
      headerActiveBackground: "#445566",
      headerActiveText: "#ffffff",
      headerButtonBackground: "#778899",
      headerButtonText: "#101010",
    }
    expect(headerTokenCss(theme)).toContain("--color-header:#112233")
    expect(headerTokenCss(theme)).toContain("--color-header-button:#778899")
    expect(headerTokenCss(theme)).not.toContain("--color-primary:")
  })

  it("fills missing header tokens from the published overlay colours", () => {
    const raw = {
      identity: { centreName: "Centre" },
      theme: { primary: "#3687b0", primaryDark: "#245f80" },
    }
    const merged = mergeOverlayDocument(defaultOverlayDocument(), raw)
    const resolved = applyPublishedHeaderFallback(merged, raw)
    expect(resolved.theme.headerBackground).toBe("#3687b0")
    expect(resolved.theme.headerText).toBe("#FFFFFF")
    expect(resolved.theme.headerActiveBackground).toBe("#245f80")
    expect(resolved.theme.headerActiveText).toBe("#FFFFFF")
    expect(resolved.theme.headerButtonBackground).toBe("#245f80")
    expect(resolved.theme.headerButtonText).toBe("#FFFFFF")
    expect(resolved.identity.faviconBackground).toBe("#3687b0")
  })

  it("keeps header tokens that the published overlay already stored", () => {
    const raw = {
      theme: {
        primary: "#3687b0",
        primaryDark: "#245f80",
        headerBackground: "#112233",
        headerText: "#fefefe",
        headerActiveBackground: "#445566",
        headerActiveText: "#ffffff",
        headerButtonBackground: "#778899",
        headerButtonText: "#101010",
      },
    }
    const merged = mergeOverlayDocument(defaultOverlayDocument(), raw)
    const resolved = applyPublishedHeaderFallback(merged, raw)
    expect(resolved.theme.headerBackground).toBe("#112233")
    expect(resolved.theme.headerButtonBackground).toBe("#778899")
  })

  it("uses a legacy primary colour when the stored overlay has no theme block", () => {
    const raw = legacyPatchToDocument({ primaryColor: "#3687b0" })
    const merged = mergeOverlayDocument(defaultOverlayDocument(), raw)
    const resolved = applyPublishedHeaderFallback(merged, raw)
    expect(resolved.theme.primary).toBe("#3687b0")
    expect(resolved.theme.headerBackground).toBe("#3687b0")
  })
})
