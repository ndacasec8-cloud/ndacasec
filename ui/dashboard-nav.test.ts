import { describe, expect, it } from "vitest"
import { applySidebarLabels, dashboardNav } from "@/ui/dashboard-nav"

describe("sidebar labels", () => {
  it("routes admin events and resources to separate pages", () => {
    const adminNav = dashboardNav("casec_admin")
    expect(adminNav.find((item) => item.label === "Events")?.href).toBe("/admin/events")
    expect(adminNav.find((item) => item.label === "Resources")?.href).toBe("/admin/resources")
  })

  it("keeps separate labels when two items share a path", () => {
    const nav = applySidebarLabels(
      [
        { href: "/admin/content", label: "A", icon: "events" },
        { href: "/admin/content", label: "B", icon: "resources" },
      ],
      [
        { href: "/admin/content", label: "Events" },
        { href: "/admin/content", label: "Resources" },
      ],
    )
    expect(nav.map((item) => item.label)).toEqual(["Events", "Resources"])
  })

  it("keeps the content label when an old sidebar still calls that page Events", () => {
    const nav = applySidebarLabels(dashboardNav("casec_admin"), [
      { href: "/admin/content", label: "Events" },
      { href: "/admin/content", label: "Resources" },
    ])
    expect(nav.filter((item) => item.label === "Events")).toHaveLength(1)
    expect(nav.find((item) => item.href === "/admin/content")?.label).toBe("Content & Notices")
  })
})
