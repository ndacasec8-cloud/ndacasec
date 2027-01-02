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
})
