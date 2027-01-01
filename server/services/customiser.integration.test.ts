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
import { defaultOverlayDocument, uploadedLogo } from "@/server/customiser/document"
import { getDb } from "@/server/db/client"
import { brandAssets } from "@/server/db/schema"
import { getObjectStore } from "@/server/files"
import { readBrandAsset, storeBrandAsset } from "@/server/services/brand-assets"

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

  it("FR-CUS-01: each brand upload keeps its own image across draft, publish and revert", async () => {
    const admin = await createPortalUser({
      email: "brand-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "system_admin",
    })
    const png = (marker: number) => new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, marker])
    const markerOf = async (src: string) => (await readBrandAsset(src.replace("/api/brand/", "")))?.bytes.at(-1)
    const withSlide = (image: string) => {
      const document = defaultOverlayDocument()
      document.home.slides[0]!.image = image
      return document
    }
    const liveSlide = async () => (await getPublishedDocument()).home.slides[0]!.image

    const first = await storeBrandAsset({ actor: admin, assetId: "hero-1", bytes: png(1) })
    await publishOverlay(admin, withSlide(first.src))
    const second = await storeBrandAsset({ actor: admin, assetId: "hero-1", bytes: png(2) })
    await saveOverlayDraft(admin, withSlide(second.src))

    expect(second.src).not.toBe(first.src)
    expect(await liveSlide()).toBe(first.src)
    expect(await markerOf(first.src)).toBe(1)

    await publishOverlay(admin, withSlide(second.src))
    expect(await markerOf(await liveSlide())).toBe(2)
    await revertOverlay(admin)
    expect(await markerOf(await liveSlide())).toBe(1)
  })

  it("reverting the only published version restores the school defaults", async () => {
    const admin = await createPortalUser({
      email: "first-revert@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "system_admin",
    })
    const document = defaultOverlayDocument()
    document.identity.logoSrc = "/api/brand/logo"
    await publishOverlay(admin, document)
    expect(uploadedLogo((await getPublishedDocument()).identity)?.src).toBe("/api/brand/logo")
    await revertOverlay(admin)
    expect(uploadedLogo((await getPublishedDocument()).identity)).toBeNull()
  })

  it("keeps older fixed brand addresses readable and refuses unknown slots", async () => {
    const admin = await createPortalUser({
      email: "slot-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "system_admin",
    })
    await getObjectStore().put("brand/logo", new Uint8Array([7]), "image/png")
    await getDb().insert(brandAssets).values({ id: "logo", objectKey: "brand/logo", contentType: "image/png", byteSize: 1 })
    expect((await readBrandAsset("logo"))?.bytes.at(0)).toBe(7)
    await expect(
      storeBrandAsset({ actor: admin, assetId: "../logo", bytes: new Uint8Array([1]) }),
    ).rejects.toThrow("Unknown brand asset")
  })
})
