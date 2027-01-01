import { beforeEach, describe, expect, it } from "vitest"
import { POST as postOverlay } from "@/app/api/overlay/route"
import { createPortalUser } from "@/server/services/accounts"
import {
  getLiveSchoolConfig,
  getLiveTheme,
  getPublishedDocument,
  publishOverlay,
  revertOverlay,
  saveOverlayDraft,
} from "@/server/services/overlay"
import { signInHeaders } from "@/test/auth-headers"
import { resetKernelTables } from "@/test/helpers"
import { defaultOverlayDocument } from "@/server/customiser/document"

const PASSWORD = "Campus#Portal9"

describe("customiser overlay", () => {
  beforeEach(async () => {
    await resetKernelTables()
  })

  it("publishes a colour, centre name, and home section order for public pages", async () => {
    const admin = await createPortalUser({
      email: "customiser@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "system_admin",
    })
    const document = defaultOverlayDocument()
    document.identity.centreName = "Northbridge Careers"
    document.theme.primary = "#123456"
    document.home.sectionOrder = ["hero", "events", "features", "about", "opportunities", "testimonials", "booking"]
    await publishOverlay(admin, document)

    const school = await getLiveSchoolConfig()
    const theme = await getLiveTheme()
    const published = await getPublishedDocument()
    expect(school.centreName).toBe("Northbridge Careers")
    expect(theme.colors.primary).toBe("#123456")
    expect(published.home.sectionOrder[1]).toBe("events")
  })

  it("refuses overlay writes without settings.write", async () => {
    const student = await createPortalUser({
      email: "student-cus@example.edu",
      password: PASSWORD,
      fullName: "Student",
      role: "student",
    })
    const headers = await signInHeaders(student.email, PASSWORD)
    const response = await postOverlay(
      new Request("http://localhost:3000/api/overlay", {
        method: "POST",
        headers,
        body: JSON.stringify({ action: "publish", document: defaultOverlayDocument() }),
      }),
    )
    expect(response.status).toBe(403)
  })

  it("keeps a draft unpublished until publish", async () => {
    const admin = await createPortalUser({
      email: "draft-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "system_admin",
    })
    const draft = defaultOverlayDocument()
    draft.identity.centreName = "Draft Centre"
    await saveOverlayDraft(admin, draft)
    expect((await getLiveSchoolConfig()).centreName).not.toBe("Draft Centre")
  })

  it("reverts a published centre name and colour to the previous version", async () => {
    const admin = await createPortalUser({
      email: "revert-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "system_admin",
    })
    const first = defaultOverlayDocument()
    first.identity.centreName = "First Centre"
    first.theme.primary = "#123456"
    await publishOverlay(admin, first)
    const second = defaultOverlayDocument()
    second.identity.centreName = "Second Centre"
    second.theme.primary = "#0b5fff"
    await publishOverlay(admin, second)
    await revertOverlay(admin)
    expect((await getLiveSchoolConfig()).centreName).toBe("First Centre")
    expect((await getLiveTheme()).colors.primary).toBe("#123456")
  })
})
