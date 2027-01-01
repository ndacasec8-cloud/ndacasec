import { describe, expect, it } from "vitest"
import { applySidebarLabels, dashboardNav } from "@/ui/dashboard-nav"

describe("sidebar labels", () => {
  it("keeps separate labels when two admin items share a path", () => {
    const nav = applySidebarLabels(dashboardNav("casec_admin"), [
      { href: "/admin", label: "Overview" },
      { href: "/admin/opportunities", label: "Opportunities" },
      { href: "/admin/content", label: "Events" },
      { href: "/admin/content", label: "Resources" },
    ])
    expect(nav.filter((item) => item.href === "/admin/content").map((item) => item.label)).toEqual([
      "Events",
      "Resources",
    ])
  })
})
