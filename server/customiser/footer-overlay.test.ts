import { describe, expect, it } from "vitest"
import { defaultOverlayDocument, mergeOverlayDocument } from "@/server/customiser/document"
import { overlayDocumentSchema } from "@/server/customiser/validate"

describe("footer overlay", () => {
  it("fills footer fields when an older overlay does not have them", () => {
    const defaults = defaultOverlayDocument()
    const older = structuredClone(defaults) as Record<string, unknown>
    const identity = { ...(older.identity as Record<string, unknown>) }
    const pages = { ...(older.pages as Record<string, unknown>) }
    delete identity.officeHours
    delete identity.footerLogoBadge
    delete pages.quickLinksLabel
    delete pages.footerColumns
    delete pages.designedBy
    older.identity = identity
    older.pages = pages
    const merged = mergeOverlayDocument(defaults, older)
    expect(overlayDocumentSchema.parse(merged).pages.quickLinksLabel).toBe("Quick Links")
    expect(merged.identity.footerLogoBadge).toBe(true)
    expect(merged.pages.designedBy.length).toBeGreaterThan(0)
    expect(merged.pages.footerColumns.officeHours).toBe(true)
    expect(merged.pages.footerColumns.socialLinks).toBe(true)
  })

  it("shortens the old audience heading so it stays on one line", () => {
    const defaults = defaultOverlayDocument()
    const merged = mergeOverlayDocument(defaults, {
      pages: { audienceLinksLabel: "For Students / For Employers" },
      theme: { footer: defaults.theme.footer, footerMuted: defaults.theme.footerMuted },
    })
    expect(merged.pages.audienceLinksLabel).toBe("Get Started")
    expect(merged.theme.footerHeading).toBe("#FFFFFF")
  })
})
