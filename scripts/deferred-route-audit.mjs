import { config } from "dotenv"
config({ path: ".env.local" })
config()
import { chromium } from "playwright"
import { readFileSync, writeFileSync, mkdirSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import postgres from "postgres"

const require = createRequire(import.meta.url)
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8")
const base = process.env.APP_URL ?? "http://localhost:3000"
const outDir = process.env.SCREENSHOT_DIR ?? "/opt/cursor/artifacts/route-screenshots"
mkdirSync(outDir, { recursive: true })
mkdirSync("var", { recursive: true })

const slug = (route, viewport) =>
  `${viewport}-${route.replace(/^\//, "").replaceAll("/", "__") || "home"}`

const PUBLIC_ROUTES = [
  "/",
  "/about",
  "/contact",
  "/opportunities",
  "/events",
  "/resources",
  "/faq",
  "/privacy",
  "/terms",
  "/alumni-connect",
  "/newsletter/confirm",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/invite",
  "/set-password",
]

const SIGNED_IN = [
  [
    "browser-student@example.edu",
    [
      "/student",
      "/student/profile",
      "/student/complete-profile",
      "/applications",
      "/counselling",
      "/siwes",
      "/cv",
      "/cv-clinic",
      "/recommendations",
      "/saved-jobs",
      "/directory",
      "/outcomes",
      "/seasons",
      "/account",
      "/opportunities",
      "/events",
      "/resources",
    ],
  ],
  ["browser-alumni@example.edu", ["/alumni", "/alumni/profile", "/alumni/complete-profile"]],
  [
    "browser-employer@example.edu",
    [
      "/employer",
      "/employer/organisation",
      "/employer/opportunities",
      "/employer/complete-profile",
      "/employer/siwes",
    ],
  ],
  [
    "browser-counsellor@example.edu",
    ["/counsellor", "/counsellor/bookings", "/counsellor/cases", "/counsellor/clinic"],
  ],
  [
    "browser-admin@example.edu",
    [
      "/admin",
      "/admin/students",
      "/admin/employers",
      "/admin/applications",
      "/admin/opportunities",
      "/admin/documents",
      "/admin/verification",
      "/admin/users",
      "/admin/users/invite",
      "/admin/content",
      "/admin/resources",
      "/admin/events",
      "/admin/notifications",
      "/admin/enquiries",
      "/admin/newsletter",
      "/admin/reports",
      "/admin/readiness",
      "/admin/monitoring",
      "/admin/audit",
      "/admin/mentoring",
      "/admin/privacy",
      "/admin/migration",
      "/admin/siwes",
      "/admin/seasons",
      "/admin/categories",
    ],
  ],
  [
    "browser-system@example.edu",
    ["/system", "/system/settings", "/system/roles", "/system/customiser", "/system/backup"],
  ],
]

const VIEWPORTS = [
  { name: "desktop", width: 1280, height: 800 },
  { name: "mobile", width: 390, height: 844 },
]

const clearRateLimits = async () => {
  const url = process.env.DATABASE_URL
  if (!url) return
  const sql = postgres(url, { max: 1 })
  try {
    await sql`truncate table rate_limits`
  } finally {
    await sql.end({ timeout: 5 })
  }
}

const login = async (page, email) => {
  await clearRateLimits()
  await page.goto(`${base}/login`, { waitUntil: "networkidle" })
  await page.getByLabel(/Email/i).fill(email)
  await page.locator("#password").fill("Campus#Portal9")
  await page.getByRole("button", { name: /Secure Login|Sign in|Log in/i }).click()
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 30000 })
}

const capture = async (page, route, viewport, results) => {
  const started = Date.now()
  const response = await page.goto(`${base}${route}`, { waitUntil: "networkidle", timeout: 45000 })
  const status = response?.status() ?? 0
  const file = `${slug(route, viewport)}.png`
  await page.screenshot({ path: path.join(outDir, file), fullPage: true })
  await page.addScriptTag({ content: axeSource })
  const axe = await page.evaluate(async () =>
    window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag22aa"] }),
  )
  results.pages.push({
    path: route,
    viewport,
    status,
    elapsedMs: Date.now() - started,
    screenshot: file,
    violations: axe.violations.map((item) => ({
      id: item.id,
      impact: item.impact,
      nodes: item.nodes.length,
      help: item.help,
      targets: item.nodes.slice(0, 3).map((node) => node.target),
    })),
  })
}

const run = async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true })
  const results = { base, pages: [], errors: [] }

  for (const route of PUBLIC_ROUTES) {
    for (const viewport of VIEWPORTS) {
      const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height } })
      try {
        await capture(page, route, viewport.name, results)
      } catch (error) {
        results.errors.push({ path: route, viewport: viewport.name, message: String(error) })
      }
      await page.close()
    }
  }

  for (const [email, routes] of SIGNED_IN) {
    const context = await browser.newContext()
    const page = await context.newPage()
    try {
      await page.setViewportSize({ width: VIEWPORTS[0].width, height: VIEWPORTS[0].height })
      await login(page, email)
      const storage = await context.storageState()
      await context.close()

      for (const viewport of VIEWPORTS) {
        const signed = await browser.newContext({
          storageState: storage,
          viewport: { width: viewport.width, height: viewport.height },
        })
        const signedPage = await signed.newPage()
        for (const route of routes) {
          try {
            await capture(signedPage, route, viewport.name, results)
          } catch (error) {
            results.errors.push({ path: route, email, viewport: viewport.name, message: String(error) })
          }
        }
        await signed.close()
      }
    } catch (error) {
      results.errors.push({ email, message: String(error) })
      await context.close().catch(() => {})
    }
  }

  await browser.close()

  writeFileSync("var/deferred-route-audit.json", JSON.stringify(results, null, 2))
  const serious = results.pages.flatMap((page) =>
    page.violations.filter((item) => item.impact === "critical" || item.impact === "serious"),
  )
  const summary = {
    pages: results.pages.length,
    errors: results.errors.length,
    seriousOrCritical: serious.length,
    statusCounts: results.pages.reduce((acc, page) => {
      acc[page.status] = (acc[page.status] ?? 0) + 1
      return acc
    }, {}),
    topViolations: Object.entries(
      results.pages
        .flatMap((page) => page.violations)
        .reduce((acc, item) => {
          acc[`${item.id}:${item.impact}`] = (acc[`${item.id}:${item.impact}`] ?? 0) + 1
          return acc
        }, {}),
    )
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20),
    errorSample: results.errors.slice(0, 20),
    seriousByPath: Object.entries(
      results.pages.reduce((acc, page) => {
        const hits = page.violations.filter((item) => item.impact === "critical" || item.impact === "serious")
        if (!hits.length) return acc
        acc[page.path] = [...new Set([...(acc[page.path] ?? []), ...hits.map((item) => item.id)])]
        return acc
      }, {}),
    ),
  }
  writeFileSync("var/deferred-route-audit-summary.json", JSON.stringify(summary, null, 2))
  console.log(JSON.stringify(summary, null, 2))
  if (results.errors.length || serious.length) process.exitCode = 1
}

run().catch((error) => {
  console.error(error)
  process.exit(1)
})
