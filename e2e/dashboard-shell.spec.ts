import { expect, test, type Page } from "playwright/test"

const PASSWORD = "Campus#Portal9"

const roles = [
  {
    email: "browser-system@example.edu",
    pages: ["/system", "/system/customiser", "/system/settings", "/system/roles", "/admin/users", "/admin/users/invite", "/admin/audit", "/account"],
  },
  {
    email: "browser-admin@example.edu",
    pages: [
      "/admin",
      "/admin/opportunities",
      "/admin/opportunities/new",
      "/admin/events",
      "/admin/resources",
      "/admin/content",
      "/admin/verification",
      "/admin/employers",
      "/admin/applications",
      "/admin/siwes",
      "/admin/seasons",
      "/admin/users",
      "/admin/students",
      "/admin/mentoring",
      "/admin/categories",
      "/admin/readiness",
      "/admin/privacy",
      "/admin/migration",
      "/admin/reports",
      "/admin/audit",
      "/counsellor/bookings",
      "/counsellor/cases",
      "/counsellor/clinic",
    ],
  },
  {
    email: "browser-student@example.edu",
    pages: ["/student", "/student/profile", "/student/complete-profile", "/applications", "/saved-jobs", "/account"],
  },
  {
    email: "browser-alumni@example.edu",
    pages: ["/alumni", "/alumni/profile", "/alumni/complete-profile", "/account"],
  },
  {
    email: "browser-employer@example.edu",
    pages: ["/employer/opportunities", "/employer/siwes", "/account"],
  },
  {
    email: "browser-counsellor@example.edu",
    pages: ["/counsellor", "/counsellor/bookings", "/counsellor/cases", "/counsellor/clinic", "/account"],
  },
] as const

const viewports = [
  { width: 1024, height: 576, zoom: 1 },
  { width: 1366, height: 768, zoom: 1 },
  { width: 1280, height: 600, zoom: 1 },
  { width: 390, height: 844, zoom: 1 },
  { width: 1024, height: 576, zoom: 1.25 },
  { width: 1366, height: 768, zoom: 1.25 },
  { width: 1280, height: 600, zoom: 1.25 },
  { width: 390, height: 844, zoom: 1.25 },
]

const signIn = async (page: Page, email: string) => {
  await page.goto("/login")
  await page.getByLabel("Email").fill(email)
  await page.getByRole("textbox", { name: "Password" }).fill(PASSWORD)
  await page.getByRole("button", { name: "Secure Login" }).click()
  try {
    await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 30000 })
  } catch (error) {
    const alert = await page.locator("[role='alert'], .ui-alert, .type-help").first().textContent().catch(() => null)
    throw new Error(`Sign-in failed for ${email}${alert ? `: ${alert}` : ""}`, { cause: error })
  }
}

const assertShell = async (page: Page, path: string) => {
  const response = await page.goto(path)
  expect(response?.ok() || response?.status() === 304).toBeTruthy()
  const shell = page.locator("[data-dashboard-shell]")
  await expect(shell).toBeVisible()
  const metrics = await page.evaluate(() => {
    const shellEl = document.querySelector("[data-dashboard-shell]")
    const main = document.querySelector("[data-dashboard-main]")
    if (!(shellEl instanceof HTMLElement) || !(main instanceof HTMLElement)) return null
    return {
      innerHeight: window.innerHeight,
      innerWidth: window.innerWidth,
      shellHeight: shellEl.getBoundingClientRect().height,
      scrollWidth: document.documentElement.scrollWidth,
      mainOverflow: getComputedStyle(main).overflowY,
    }
  })
  expect(metrics).not.toBeNull()
  expect(metrics!.shellHeight).toBeGreaterThanOrEqual(metrics!.innerHeight - 1)
  expect(metrics!.scrollWidth).toBeLessThanOrEqual(metrics!.innerWidth + 1)
  expect(metrics!.mainOverflow).not.toBe("hidden")

  const last = page.locator("[data-dashboard-main]").locator("a:visible, button:visible, input:visible, textarea:visible, select:visible").last()
  if (await last.count()) {
    await last.evaluate((element) => element.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" }))
    const box = await last.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.y).toBeGreaterThanOrEqual(0)
    expect(box!.y + box!.height).toBeLessThanOrEqual((page.viewportSize()?.height ?? 0) + 1)
    const hit = await page.evaluate(({ x, y }) => {
      const node = document.elementFromPoint(x, y)
      if (node?.closest("nextjs-portal")) return true
      return Boolean(node?.closest("a, button, input, textarea, select, label"))
    }, { x: box!.x + Math.min(box!.width / 2, 20), y: box!.y + Math.min(box!.height / 2, 12) })
    expect(hit).toBe(true)
  }

  if ((page.viewportSize()?.width ?? 0) >= 1024) {
    const sidebar = page.locator("[data-dashboard-sidebar]")
    await expect(sidebar).toBeVisible()
    const sidebarBox = await sidebar.boundingBox()
    expect(sidebarBox).not.toBeNull()
    expect(sidebarBox!.height).toBeGreaterThanOrEqual((page.viewportSize()?.height ?? 0) - 1)
    expect(sidebarBox!.y).toBeLessThanOrEqual(1)
    expect(sidebarBox!.y + sidebarBox!.height).toBeGreaterThanOrEqual((page.viewportSize()?.height ?? 0) - 1)
  } else {
    await page.getByRole("button", { name: "Open menu" }).click()
    await expect(page.getByRole("link", { name: "Back to portal" })).toBeVisible()
    await page.getByRole("button", { name: "Close sidebar" }).click()
  }
}

test("dashboard pages stay fully reachable", async ({ page }) => {
  test.setTimeout(900000)
  for (const role of roles) {
    await signIn(page, role.email)
    for (const viewport of viewports) {
      await page.setViewportSize({
        width: Math.round(viewport.width / viewport.zoom),
        height: Math.round(viewport.height / viewport.zoom),
      })
      for (const path of role.pages) {
        await assertShell(page, path)
      }
    }
    await page.getByRole("button", { name: "Sign out" }).click()
    await page.waitForURL((url) => !url.pathname.startsWith("/admin") && !url.pathname.startsWith("/system"))
  }
})
