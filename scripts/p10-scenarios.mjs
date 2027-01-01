import { chromium } from "playwright"
import { writeFileSync, mkdirSync } from "node:fs"

const base = process.env.APP_URL ?? "http://localhost:3000"
const password = "Campus#Portal9"

const login = async (page, email) => {
  await page.goto(`${base}/login`)
  await page.getByLabel("Email").fill(email)
  await page.getByRole("textbox", { name: "Password" }).fill(password)
  await page.getByRole("button", { name: "Secure Login" }).click()
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 15000 })
}

const run = async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true })
  const results = {}

  const register = await browser.newPage()
  const stamp = Date.now()
  await register.goto(`${base}/register`)
  await register.getByLabel("Full name").fill("Scenario Student")
  await register.getByLabel("Matric number").fill(`SCN${stamp}`)
  await register.getByLabel("Email").fill(`scenario-student-${stamp}@example.edu`)
  await register.getByRole("textbox", { name: "Password" }).fill(password)
  await register.locator("#privacyAccepted").check()
  await register.getByRole("button", { name: "Create account" }).click()
  await register.getByText(/Registration received|verification/i).waitFor({ timeout: 15000 })
  results.scenario1 = { registeredInBrowser: true }
  await register.close()

  const student = await browser.newPage()
  await login(student, "browser-student@example.edu")
  await student.goto(`${base}/student`)
  results.scenario1.studentHome = await student.getByRole("heading").first().textContent()
  await student.goto(`${base}/opportunities`)
  results.scenario1.opportunities = student.url()
  await student.goto(`${base}/recommendations`)
  results.scenario1.recommendations = student.url()
  await student.goto(`${base}/applications`)
  results.scenario1.applications = student.url()
  await student.goto(`${base}/student/profile`)
  results.scenario2 = { profileVisible: Boolean(await student.getByRole("heading").first().textContent()) }
  await student.goto(`${base}/counselling`)
  results.scenario4 = { studentCounselling: student.url() }
  await student.goto(`${base}/siwes`)
  results.scenario5 = { siwes: student.url(), heading: await student.getByRole("heading").first().textContent() }
  await student.close()

  const employer = await browser.newPage()
  await login(employer, "browser-employer@example.edu")
  await employer.goto(`${base}/employer`)
  results.scenario3 = { employerHome: employer.url() }
  await employer.goto(`${base}/employer/organisation`)
  results.scenario3.organisation = employer.url()
  await employer.goto(`${base}/employer/opportunities`)
  results.scenario3.opportunities = employer.url()
  await employer.close()

  const counsellor = await browser.newPage()
  await login(counsellor, "browser-counsellor@example.edu")
  await counsellor.goto(`${base}/counsellor/bookings`)
  results.scenario4.bookings = counsellor.url()
  await counsellor.goto(`${base}/counsellor/cases`)
  results.scenario4.cases = counsellor.url()
  await counsellor.close()

  const alumni = await browser.newPage()
  await login(alumni, "browser-alumni@example.edu")
  await alumni.goto(`${base}/alumni`)
  results.scenario6 = { alumniHome: alumni.url() }
  await alumni.goto(`${base}/directory`)
  results.scenario6.directory = alumni.url()
  await alumni.close()

  const admin = await browser.newPage()
  await login(admin, "browser-admin@example.edu")
  await admin.goto(`${base}/admin/verification`)
  results.scenario2.verificationQueue = admin.url()
  await admin.goto(`${base}/admin`)
  results.scenario7 = {
    dashboard: admin.url(),
    heading: await admin.getByRole("heading").first().textContent(),
  }
  await admin.goto(`${base}/admin/employers`)
  results.scenario7.employers = admin.url()
  await admin.goto(`${base}/admin/opportunities`)
  results.scenario7.listings = admin.url()
  await admin.goto(`${base}/admin/reports`)
  results.scenario7.reports = admin.url()
  await admin.goto(`${base}/admin/audit`)
  results.scenario7.audit = admin.url()
  await admin.close()

  const system = await browser.newPage()
  await login(system, "browser-system@example.edu")
  await system.goto(`${base}/system/customiser`)
  results.scenario8 = {
    customiser: system.url(),
    heading: await system.getByRole("heading").first().textContent(),
  }
  await system.goto(`${base}/system/settings`)
  results.scenario8.settings = system.url()
  await system.close()

  await browser.close()
  mkdirSync("var", { recursive: true })
  writeFileSync("var/p10-scenario-results.json", JSON.stringify(results, null, 2))
  console.log(JSON.stringify(results, null, 2))
}

run().catch((error) => {
  console.error(error)
  process.exit(1)
})
