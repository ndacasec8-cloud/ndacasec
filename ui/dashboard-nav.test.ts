import { describe, expect, it } from "vitest"
import { applySidebarLabels, dashboardNav, dashboardNavGroups, reconcileSidebar } from "@/ui/dashboard-nav"

describe("sidebar labels", () => {
  it("labels the student CV builder route clearly", () => {
    const nav = dashboardNav("student")
    expect(nav.find((item) => item.href === "/cv")?.label).toBe("CV builder")
    expect(nav.some((item) => /run-?las/i.test(item.label) || item.href.includes("run-las"))).toBe(false)
  })

  it("groups centre administration and keeps announcements separate from resources", () => {
    const groups = dashboardNavGroups("casec_admin")
    expect(groups.map((group) => group.heading)).toEqual([
      "Overview",
      "Career services management",
      "Communication & resources",
      "Reporting",
      "System administration",
    ])
    const adminNav = dashboardNav("casec_admin")
    expect(adminNav.find((item) => item.label === "Announcements")?.href).toBe("/admin/content")
    expect(adminNav.find((item) => item.label === "Career Resources")?.href).toBe("/admin/resources")
    expect(adminNav.find((item) => item.label === "Notifications")?.href).toBe("/admin/notifications")
    expect(adminNav.find((item) => item.label === "Support & Enquiries")?.href).toBe("/admin/enquiries")
    expect(adminNav.find((item) => item.label === "Students & Graduates")?.href).toBe("/admin/students")
    expect(adminNav.some((item) => item.href === "/admin/users")).toBe(false)
  })

  it("lets a system administrator see operational groups and system administration", () => {
    const groups = dashboardNavGroups("system_admin")
    expect(groups.at(-1)?.heading).toBe("System administration")
    expect(groups.at(-1)?.items.map((item) => item.href)).toEqual([
      "/admin/users",
      "/admin/privacy",
      "/admin/migration",
      "/system/settings",
      "/system/roles",
      "/system/customiser",
      "/admin/audit",
      "/system/backup",
    ])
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

  it("keeps a custom label for a page that is still in the menu", () => {
    const nav = applySidebarLabels(dashboardNav("casec_admin"), [
      { href: "/admin/content", label: "Notices" },
    ])
    expect(nav.find((item) => item.href === "/admin/content")?.label).toBe("Notices")
  })

  it("drops retired sidebar pages and adds the current ones", () => {
    const reconciled = reconcileSidebar("casec_admin", [
      { href: "/admin/profiles", label: "Profiles" },
      { href: "/admin/content", label: "Notices" },
    ])
    expect(reconciled.some((item) => item.href === "/admin/profiles")).toBe(false)
    expect(reconciled.find((item) => item.href === "/admin/students")?.label).toBe("Students & Graduates")
    expect(reconciled.find((item) => item.href === "/admin/content")?.label).toBe("Notices")
  })

  it("replaces the previous default sidebar labels with the current names", () => {
    const nav = applySidebarLabels(dashboardNav("casec_admin"), [
      { href: "/admin", label: "Overview" },
      { href: "/admin/opportunities", label: "Opportunities" },
      { href: "/admin/content", label: "Content & Notices" },
      { href: "/admin/resources", label: "Resources" },
      { href: "/admin/reports", label: "Reports" },
    ])
    expect(nav.find((item) => item.href === "/admin")?.label).toBe("Dashboard")
    expect(nav.find((item) => item.href === "/admin/opportunities")?.label).toBe("Career Opportunities")
    expect(nav.find((item) => item.href === "/admin/content")?.label).toBe("Announcements")
    expect(nav.find((item) => item.href === "/admin/resources")?.label).toBe("Career Resources")
    expect(nav.find((item) => item.href === "/admin/reports")?.label).toBe("Reports & Analytics")
  })
})
