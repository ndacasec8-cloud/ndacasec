import { chromium } from "playwright"
import { readFileSync, writeFileSync, mkdirSync } from "node:fs"
import { createRequire } from "node:module"

const require = createRequire(import.meta.url)
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8")
const base = process.env.APP_URL ?? "http://localhost:3000"

const PUBLIC_PAGES = [
  "/",
  "/about",
  "/contact",
  "/opportunities",
  "/events",
  "/resources",
  "/privacy",
  "/terms",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/invite",
  "/set-password",
]

const run = async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
  })
  const results = {
    pages: [],
    keyboard: {},
    performance: {},
    viewports: {},
    scenarios: {},
  }

  for (const path of PUBLIC_PAGES) {
    const page = await browser.newPage()
    const started = Date.now()
    const response = await page.goto(`${base}${path}`, { waitUntil: "networkidle" })
    const elapsed = Date.now() - started
    await page.addScriptTag({ content: axeSource })
    const axe = await page.evaluate(async () => {
      return await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag22aa"] })
    })
    results.pages.push({
      path,
      status: response?.status() ?? 0,
      elapsedMs: elapsed,
      violations: axe.violations.map((item) => ({
        id: item.id,
        impact: item.impact,
        nodes: item.nodes.length,
      })),
    })
    await page.close()
  }

  const login = await browser.newPage()
  await login.goto(`${base}/login`)
  await login.keyboard.press("Tab")
  const first = await login.evaluate(() => document.activeElement?.textContent ?? document.activeElement?.tagName)
  results.keyboard.loginFirstFocus = first
  await login.close()

  const searchStarted = Date.now()
  const search = await fetch(`${base}/api/opportunities?query=intern`)
  results.performance.searchMs = Date.now() - searchStarted
  results.performance.searchStatus = search.status

  for (const width of [375, 768, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 800 } })
    await page.goto(`${base}/`)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
    results.viewports[width] = { overflow }
    await page.close()
  }

  const signedIn = [
    ["browser-student@example.edu", ["/student", "/student/profile", "/applications", "/counselling", "/siwes", "/cv", "/account"]],
    ["browser-admin@example.edu", ["/admin", "/admin/reports", "/admin/content", "/admin/audit"]],
    ["browser-employer@example.edu", ["/employer", "/employer/opportunities"]],
    ["browser-counsellor@example.edu", ["/counsellor", "/counsellor/bookings"]],
    ["browser-system@example.edu", ["/system", "/system/settings", "/system/customiser"]],
  ]
  for (const [email, paths] of signedIn) {
    const page = await browser.newPage()
    await page.goto(`${base}/login`)
    await page.getByLabel("Email").fill(email)
    await page.getByRole("textbox", { name: "Password" }).fill("Campus#Portal9")
    await page.getByRole("button", { name: "Secure Login" }).click()
    await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 15000 })
    for (const path of paths) {
      const started = Date.now()
      const response = await page.goto(`${base}${path}`, { waitUntil: "networkidle" })
      await page.addScriptTag({ content: axeSource })
      const axe = await page.evaluate(async () => {
        return await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag22aa"] })
      })
      results.pages.push({
        path,
        status: response?.status() ?? 0,
        elapsedMs: Date.now() - started,
        violations: axe.violations.map((item) => ({
          id: item.id,
          impact: item.impact,
          nodes: item.nodes.length,
        })),
      })
    }
    await page.close()
  }

  const health = await fetch(`${base}/api/health`)
  results.scenarios.health = await health.json()

  const student = await browser.newPage()
  await student.goto(`${base}/register`)
  results.scenarios.scenario1RegisterVisible = await student.getByRole("heading").first().textContent()
  await student.goto(`${base}/login`)
  results.scenarios.scenario1LoginVisible = await student.getByRole("heading").first().textContent()
  await student.close()

  const admin = await browser.newPage()
  await admin.goto(`${base}/admin`)
  results.scenarios.scenario7AdminRedirect = admin.url()
  await admin.close()

  await browser.close()

  mkdirSync("var", { recursive: true })
  writeFileSync("var/p10-browser-results.json", JSON.stringify(results, null, 2))
  const critical = results.pages.flatMap((page) =>
    page.violations.filter((item) => item.impact === "critical" || item.impact === "serious"),
  )
  console.log(JSON.stringify({ pages: results.pages.length, seriousOrCritical: critical.length, performance: results.performance, viewports: results.viewports }, null, 2))
  if (critical.length) process.exitCode = 1
}

run().catch((error) => {
  console.error(error)
  process.exit(1)
})
