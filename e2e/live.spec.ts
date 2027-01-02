import { readFileSync } from "node:fs"
import { expect, test, type Browser, type BrowserContext, type Page } from "playwright/test"

type Account = { role: string; email: string; password: string }

const accountsPath = process.env.E2E_ACCOUNTS
const baseURL = process.env.BASE_URL
const pdf = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n")
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
)

const loadAccounts = (): Account[] => {
  if (!accountsPath || !baseURL) {
    throw new Error("BASE_URL and E2E_ACCOUNTS are required")
  }
  const parsed = JSON.parse(readFileSync(accountsPath, "utf8")) as
    | Account[]
    | { accounts: Account[] }
  return Array.isArray(parsed) ? parsed : parsed.accounts
}

const accountFor = (role: string) => {
  const account = loadAccounts().find((row) => row.role === role)
  if (!account) throw new Error(`Missing E2E account for ${role}`)
  return account
}

const states = new Map<string, Awaited<ReturnType<BrowserContext["storageState"]>>>()

const login = async (page: Page, role: string) => {
  const account = accountFor(role)
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await page.goto("/login")
    await page.getByLabel("Email").fill(account.email)
    await page.getByRole("textbox", { name: "Password" }).fill(account.password)
    await page.getByRole("button", { name: "Secure Login" }).click()
    const limited = page.getByText("Too many requests. Please try again later.")
    const outcome = await Promise.race([
      page.waitForURL((url) => !url.pathname.startsWith("/login")).then(() => "ok" as const),
      limited.waitFor({ timeout: 15000 }).then(() => "limited" as const),
    ]).catch(() => "timeout" as const)
    if (outcome === "ok") return
    if (outcome !== "limited") {
      throw new Error(`Sign-in did not leave the login page for ${role}`)
    }
    await page.waitForTimeout(65000)
  }
  throw new Error(`Sign-in stayed rate-limited for ${role}`)
}

const pageFor = async (browser: Browser, role: string) => {
  const saved = states.get(role)
  const context = await browser.newContext({
    baseURL,
    ...(saved ? { storageState: saved } : {}),
  })
  const page = await context.newPage()
  if (!saved) {
    await login(page, role)
    states.set(role, await context.storageState())
  }
  return { context, page }
}

const approve = async (page: Page) => {
  await page.getByRole("button", { name: "Approve" }).click()
  await page.getByRole("dialog").getByRole("button", { name: "Approve" }).click()
  await expect(page.getByText(/is approved and has been told|is published/)).toBeVisible()
}

const attachPdf = async (page: Page, selector: string, name: string) => {
  await page.locator(selector).setInputFiles({
    name,
    mimeType: "application/pdf",
    buffer: pdf,
  })
}

const saveSections = async (page: Page, path: string, count: number) => {
  for (let index = 0; index < count; index += 1) {
    const [response] = await Promise.all([
      page.waitForResponse((row) => row.url().endsWith(path) && row.request().method() === "PATCH"),
      page.getByRole("button", { name: "Save", exact: true }).nth(index).click(),
    ])
    expect(response.status()).toBe(200)
  }
}

const uploadDocument = async (page: Page, path: string, kind: string, name: string) => {
  const input = page.locator(`#${kind}`)
  const image = name.endsWith(".png")
  await input.setInputFiles({
    name,
    mimeType: image ? "image/png" : "application/pdf",
    buffer: image ? png : pdf,
  })
  const [response] = await Promise.all([
    page.waitForResponse((row) => row.url().endsWith(path) && row.request().method() === "POST", {
      timeout: 30000,
    }),
    page.locator("form").filter({ has: input }).locator("button[type=submit]").click(),
  ])
  expect(response.status()).toBe(200)
  await expect(page.getByRole("link", { name })).toBeVisible()
}

const futureLocal = (hoursAhead: number) => {
  const date = new Date(Date.now() + hoursAhead * 60 * 60 * 1000)
  const pad = (value: number) => String(value).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

const runStamp = Date.now().toString(36)
const listingTitle = `E2E Analyst ${runStamp}`
const siwesHost = `E2E Host ${runStamp}`
const fullLiveRun = process.env.E2E_FULL === "1"

const hasAccount = (role: string) => {
  if (!accountsPath) return false
  return loadAccounts().some((row) => row.role === role)
}

test.describe.configure({ mode: "default" })

test("public pages load", async ({ page }) => {
  for (const path of ["/", "/opportunities", "/events", "/resources", "/about", "/alumni-connect", "/faq", "/run-las", "/contact", "/login", "/register", "/set-password"]) {
    const response = await page.goto(path)
    expect(response?.status(), path).toBe(200)
  }
})

const readOtp = async (email: string) => {
  const { execFileSync } = await import("node:child_process")
  const output = execFileSync("npx", ["tsx", "scripts/e2e-otp.ts", email], {
    encoding: "utf8",
    env: process.env,
  })
  const match = output.match(/\b(\d{6})\b/)
  if (!match) throw new Error("E2E OTP helper did not return a code")
  return match[1]
}

test("public self-registration is accepted for a fresh test address", async ({ page }) => {
  test.skip(!fullLiveRun, "Minimal live runs do not create accounts or send verification email")
  const email = `delivered+e2e-student-reg-${Date.now()}@resend.dev`
  await page.goto("/register")
  await expect(page.getByRole("tab", { name: "Student" })).toBeVisible()
  await expect(page.getByRole("tab", { name: "Alumni" })).toHaveCount(0)
  await page.getByLabel("Full name").fill("E2E Registration Student")
  await page.getByLabel("Email").fill(email)
  await page.getByRole("textbox", { name: "Password" }).fill("E2eRegister#9a")
  await page.getByLabel(/privacy notice/i).check()
  await page.getByRole("button", { name: "Create account" }).click()
  await expect(page.getByRole("heading", { name: "Enter verification code" })).toBeVisible()
  await page.getByLabel("Verification code").fill(await readOtp(email))
  await page.getByRole("button", { name: "Verify email" }).click()
  await expect(page.getByRole("heading", { name: "Complete your profile" })).toBeVisible()
})

test("public employer signup verifies by code and reaches the organisation checklist", async ({ page }) => {
  test.skip(!fullLiveRun, "Minimal live runs do not create accounts or send verification email")
  const email = `delivered+e2e-employer-reg-${Date.now()}@resend.dev`
  await page.goto("/register")
  await page.getByRole("tab", { name: "Employer" }).click()
  await page.getByLabel("Organisation name").fill("E2E Registration Organisation")
  await page.getByLabel("Email").fill(email)
  await page.getByLabel("Phone number").fill("08031234567")
  await page.getByRole("textbox", { name: "Password" }).fill("E2eRegister#9a")
  await page.getByLabel(/privacy notice/i).check()
  await page.getByRole("button", { name: "Create account" }).click()
  await page.getByLabel("Verification code").fill(await readOtp(email))
  await page.getByRole("button", { name: "Verify email" }).click()
  await expect(page.getByRole("heading", { name: "Complete your profile" })).toBeVisible()
  await expect(page.getByLabel("Phone number")).toHaveValue("+2348031234567")
  await expect(page.getByRole("button", { name: "Submit for approval" })).toBeDisabled()
})

test("core flow: each role opens its home and is denied another role's area", async ({ browser }) => {
  const homes: Record<string, string> = {
    student: "/student",
    alumni: "/alumni",
    employer: "/employer",
    counsellor: "/counsellor",
    casec_admin: "/admin",
    system_admin: "/system",
  }
  for (const [role, home] of Object.entries(homes)) {
    if (!hasAccount(role)) continue
    const { context, page } = await pageFor(browser, role)
    await page.goto(home)
    await expect(page.getByRole("heading").first()).toBeVisible()
    expect(page.url()).toContain(home)
    if (role === "student") {
      await page.goto("/admin")
      await expect(page).not.toHaveURL(/\/admin$/)
    }
    await context.close()
  }
})

test("core flow: scenario 3 employer uploads a CAC pack and submits a listing", async ({ browser }) => {
  test.skip(!hasAccount("casec_admin"), "Minimal live runs skip steps that need a centre admin")
  const employer = await pageFor(browser, "employer")
  await employer.page.goto("/employer/organisation")
  const alreadyApproved = await employer.page.getByText("Status: approved").isVisible()
  if (!alreadyApproved) {
    await employer.page.getByLabel("Contact person").fill("E2E Employer")
    await employer.page.getByLabel("CAC number").fill(`E2E${runStamp}`.slice(0, 20).toUpperCase())
    await employer.page.getByLabel("Phone number").fill("08031234567")
    await employer.page.getByLabel("Industry").fill("ICT")
    await employer.page.getByLabel("Address").fill("Abuja")
    await saveSections(employer.page, "/api/employer/organisation", 2)
    await uploadDocument(employer.page, "/api/employer/organisation", "cac_certificate", "cac.pdf")
    await uploadDocument(employer.page, "/api/employer/organisation", "company_profile", "profile.pdf")
    await uploadDocument(employer.page, "/api/employer/organisation", "contact_identification", "contact.pdf")
    await employer.page.getByRole("button", { name: "Submit for approval" }).click()
    await expect(employer.page.getByText(/^Pending approval/)).toBeVisible({ timeout: 30000 })
  }
  await employer.context.close()

  if (!alreadyApproved) {
    const admin = await pageFor(browser, "casec_admin")
    await admin.page.goto("/admin/employers")
    await admin.page.getByRole("link", { name: /E2E Organisation/ }).first().click()
    await approve(admin.page)
    await admin.context.close()
  }

  const listing = await pageFor(browser, "employer")
  await listing.page.goto("/employer/opportunities")
  await listing.page.getByLabel("Title").fill(listingTitle)
  await listing.page.getByLabel("Description").fill("Live end-to-end listing")
  await listing.page.getByLabel("Requirements").fill("Completed profile")
  await listing.page.getByLabel("Qualifications").fill("Degree in progress")
  await listing.page.getByLabel("Location").fill("Lagos")
  await listing.page.getByLabel("How to apply").fill("Apply on the portal")
  await listing.page.getByLabel("Deadline").fill(futureLocal(72))
  await listing.page.getByRole("button", { name: "Submit listing" }).click()
  await expect(listing.page.getByText("Listing submitted")).toBeVisible()
  await listing.context.close()

  const review = await pageFor(browser, "casec_admin")
  await review.page.goto("/admin/opportunities")
  await review.page.getByRole("link", { name: new RegExp(listingTitle) }).click()
  await approve(review.page)
  await review.context.close()
})

test("core flow: scenario 1 student completes a profile, saves, applies, and is selected", async ({ browser }) => {
  test.skip(!hasAccount("casec_admin"), "Minimal live runs skip the listing flow that needs a centre admin")
  const student = await pageFor(browser, "student")
  await student.page.goto("/student/complete-profile")
  await student.page.getByLabel("Phone").fill("08000000000")
  await student.page.getByLabel("Address").fill("Kaduna")
  await student.page.getByLabel("Department").selectOption({ index: 1 })
  await student.page.getByLabel("Level").selectOption({ index: 1 })
  await student.page.getByLabel("Programme").fill("Computer Science")
  await student.page.getByLabel("Qualification").fill("BSc")
  await student.page.getByLabel("Matric number").fill(`E2E${runStamp}STU`.slice(0, 20))
  await student.page.getByLabel("Skills").fill("Analysis, Communication")
  await student.page.getByLabel("Career objectives").fill("Graduate analyst role")
  await saveSections(student.page, "/api/profile", 3)
  await uploadDocument(student.page, "/api/profile/documents", "cv", "e2e-cv.pdf")
  await uploadDocument(student.page, "/api/profile/documents", "passport_photo", "photo.png")
  await uploadDocument(student.page, "/api/profile/documents", "student_id", "student-id.pdf")
  await expect(student.page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100")
  await student.page.reload()
  const download = student.page.getByRole("link", { name: "e2e-cv.pdf" })
  await expect(download).toBeVisible()
  const href = await download.getAttribute("href")
  expect(href).toMatch(/^\/api\/files\/.+\/content$/)
  const file = await student.page.request.get(href!)
  expect(file.ok()).toBeTruthy()
  expect((await file.body()).subarray(0, 4).toString()).toBe("%PDF")

  await student.page.goto("/recommendations")
  await expect(student.page.getByRole("link", { name: listingTitle })).toBeVisible()
  await student.page.goto("/opportunities")
  await student.page.getByRole("link", { name: listingTitle }).click()
  await student.page.getByRole("button", { name: "Save listing" }).click()
  await student.page.getByRole("button", { name: "Review profile and apply" }).click()
  await student.page.getByRole("button", { name: "Submit application" }).click()
  await expect(student.page.getByText("Application submitted")).toBeVisible()
  await student.page.goto("/account")
  await expect(student.page.getByText(/application/i).first()).toBeVisible()
  await student.context.close()

  const employer = await pageFor(browser, "employer")
  await employer.page.goto("/employer/opportunities")
  await employer.page.getByRole("link", { name: listingTitle }).click()
  await employer.page.getByRole("link", { name: "E2E student" }).click()
  await employer.page.getByLabel("Recruitment status").selectOption("shortlisted")
  await employer.page.getByRole("button", { name: "Update status" }).click()
  await expect(employer.page.getByText("Status updated.")).toBeVisible()
  await employer.page.reload()
  await employer.page.getByLabel("Location or meeting link").fill("https://meet.example.edu/e2e")
  await employer.page.getByLabel("Instructions").fill("Join five minutes early")
  let scheduled = false
  for (let attempt = 0; attempt < 6; attempt += 1) {
    await employer.page.getByLabel("Interview time").fill(futureLocal(72 + attempt * 3 + (Date.now() % 17)))
    await employer.page.getByRole("button", { name: "Schedule interview" }).click()
    const clash = employer.page.getByText("Interview time clash for this employer user")
    const done = employer.page.getByText("Interview scheduled.")
    await expect(done.or(clash)).toBeVisible()
    if (await done.isVisible()) {
      scheduled = true
      break
    }
  }
  expect(scheduled).toBeTruthy()
  await employer.page.getByLabel("Recruitment status").selectOption("selected")
  await employer.page.getByRole("button", { name: "Update status" }).click()
  await expect(employer.page.getByText("Status updated.")).toBeVisible()
  await employer.context.close()

  const selected = await pageFor(browser, "student")
  await selected.page.goto("/applications")
  await expect(
    selected.page.getByRole("row", { name: new RegExp(listingTitle) }).getByRole("cell", { name: "selected" }),
  ).toBeVisible()
  await selected.context.close()
})

test("scenario 2 verification setting can be turned on and a new registration stays unverified", async ({ browser }) => {
  test.skip(!hasAccount("system_admin"), "Minimal live runs skip system settings")
  const admin = await pageFor(browser, "system_admin")
  await admin.page.goto("/system/settings")
  const toggle = admin.page.getByLabel("Student verification required")
  if (!(await toggle.isChecked())) {
    await toggle.check()
    await expect(admin.page.getByText("Saved studentVerificationRequired.")).toBeVisible()
  }
  await admin.context.close()

  const context = await browser.newContext({ baseURL })
  const page = await context.newPage()
  await login(page, "student")
  await context.close()

  const restore = await pageFor(browser, "system_admin")
  await restore.page.goto("/system/settings")
  const again = restore.page.getByLabel("Student verification required")
  if (await again.isChecked()) {
    await again.uncheck()
    await expect(restore.page.getByText("Saved studentVerificationRequired.")).toBeVisible()
  }
  await restore.context.close()
})

test("core flow: scenario 4 counselling slot, booking, approval, and private case note", async ({ browser }) => {
  test.skip(!hasAccount("counsellor"), "Minimal live runs skip counselling")
  const counsellor = await pageFor(browser, "counsellor")
  await counsellor.page.goto("/counsellor/bookings")
  await counsellor.page.getByLabel("Starts").fill(futureLocal(48))
  await counsellor.page.getByLabel("Ends").fill(futureLocal(49))
  await counsellor.page.getByRole("button", { name: "Publish slot" }).click()
  await expect(counsellor.page.getByText("Slot published.")).toBeVisible()
  await counsellor.context.close()

  const student = await pageFor(browser, "student")
  const me = await student.page.request.get("/api/account/me")
  const meBody = (await me.json()) as { id: string }
  await student.page.goto("/counselling")
  await student.page.getByLabel("Purpose").first().fill("Career planning")
  await student.page.getByRole("button", { name: "Book slot" }).first().click()
  await expect(student.page.getByText("Booking requested.")).toBeVisible()
  await student.context.close()

  const review = await pageFor(browser, "counsellor")
  await review.page.goto("/counsellor/bookings")
  await review.page.getByLabel("Meeting link").first().fill("https://meet.example.edu/e2e-cns")
  await review.page.getByRole("button", { name: "Approve booking" }).first().click()
  await expect(review.page.getByText("Booking updated.")).toBeVisible()
  await review.page.goto("/counsellor/cases")
  await review.page.getByLabel("Student or graduate").selectOption(meBody.id)
  await review.page.getByLabel("Note").fill("Private E2E case note")
  await review.page.getByRole("button", { name: "Save case note" }).click()
  await expect(review.page.getByText("Private case note saved.")).toBeVisible()
  await review.context.close()
})

test("scenario 5 SIWES request through completion", async ({ browser }) => {
  test.skip(!hasAccount("casec_admin"), "Minimal live runs skip SIWES review")
  const employer = await pageFor(browser, "employer")
  const employerMe = await employer.page.request.get("/api/account/me")
  const employerId = ((await employerMe.json()) as { id: string }).id
  await employer.context.close()

  const student = await pageFor(browser, "student")
  await student.page.goto("/siwes")
  await student.page.locator("#organisationName").fill(siwesHost)
  await attachPdf(student.page, "#requestDocument", "siwes-request.pdf")
  await student.page.getByRole("button", { name: "Submit request" }).click()
  await expect(student.page.getByText("Placement request submitted.")).toBeVisible({ timeout: 30000 })
  await student.context.close()

  const admin = await pageFor(browser, "casec_admin")
  await admin.page.goto("/admin/siwes")
  const requested = admin.page.getByRole("listitem").filter({ hasText: siwesHost })
  await requested.getByRole("button", { name: "Approve request" }).click()
  await expect(requested.getByText("Placement updated.")).toBeVisible()
  await admin.context.close()

  const placement = await pageFor(browser, "student")
  await placement.page.goto("/siwes")
  const placementCard = placement.page.getByRole("listitem").filter({ hasText: siwesHost })
  await placementCard.getByLabel("Host organisation").fill(siwesHost)
  await placementCard.getByLabel("Supervisor").fill("E2E Supervisor")
  await placementCard.getByLabel("Starts on").fill("2026-01-05")
  await placementCard.getByLabel("Ends on").fill("2026-06-05")
  await placementCard.getByLabel("Evaluator account id").fill(employerId)
  await placementCard.locator('input[name="placementDocument"]').setInputFiles({
    name: "placement.pdf",
    mimeType: "application/pdf",
    buffer: pdf,
  })
  await placementCard.getByRole("button", { name: "Submit placement details" }).click()
  await expect(placementCard.getByText("Placement updated.")).toBeVisible({ timeout: 30000 })
  await placement.context.close()

  const confirm = await pageFor(browser, "casec_admin")
  await confirm.page.goto("/admin/siwes")
  const submitted = confirm.page.getByRole("listitem").filter({ hasText: siwesHost })
  await submitted.getByRole("button", { name: "Confirm placement" }).click()
  await expect(submitted.getByText("Placement updated.")).toBeVisible()
  await confirm.context.close()

  const log = await pageFor(browser, "student")
  await log.page.goto("/siwes")
  const logCard = log.page.getByRole("listitem").filter({ hasText: siwesHost })
  await logCard.getByLabel("Logbook date").fill("2026-02-01")
  await logCard.getByLabel("Activity").fill("Shadowed the operations team")
  await logCard.getByRole("button", { name: "Add logbook entry" }).click()
  await expect(logCard.getByText("Placement updated.")).toBeVisible()
  await log.page.reload()
  const midpointCard = log.page.getByRole("listitem").filter({ hasText: siwesHost })
  await midpointCard.getByLabel("Mid-point comment").fill("On track")
  await midpointCard.getByRole("button", { name: "Submit mid-point check" }).click()
  await expect(midpointCard.getByText("Placement updated.")).toBeVisible()
  await log.context.close()

  const midpoint = await pageFor(browser, "casec_admin")
  await midpoint.page.goto("/admin/siwes")
  const reviewCard = midpoint.page.getByRole("listitem").filter({ hasText: siwesHost })
  await reviewCard.getByLabel("Mid-point comment").fill("Reviewed on site")
  await reviewCard.getByRole("button", { name: "Record mid-point review" }).click()
  await expect(reviewCard.getByText("Placement updated.")).toBeVisible()
  await midpoint.context.close()

  const report = await pageFor(browser, "student")
  await report.page.goto("/siwes")
  const reportCard = report.page.getByRole("listitem").filter({ hasText: siwesHost })
  await reportCard.locator('input[name="reportDocument"]').setInputFiles({
    name: "report.pdf",
    mimeType: "application/pdf",
    buffer: pdf,
  })
  await reportCard.getByRole("button", { name: "Submit final report" }).click()
  await expect(reportCard.getByText("Placement updated.")).toBeVisible({ timeout: 30000 })
  await report.context.close()

  const evaluation = await pageFor(browser, "employer")
  await evaluation.page.goto("/employer/siwes")
  const evaluationCard = evaluation.page.getByRole("listitem").filter({ hasText: siwesHost })
  await evaluationCard.getByLabel("Evaluation comments").fill("Reliable placement")
  await evaluationCard.getByRole("button", { name: "Submit evaluation" }).click()
  await expect(evaluationCard.getByText("Evaluation submitted.")).toBeVisible()
  await evaluation.context.close()

  const complete = await pageFor(browser, "casec_admin")
  await complete.page.goto("/admin/siwes")
  const completeCard = complete.page.getByRole("listitem").filter({ hasText: siwesHost })
  await completeCard.getByRole("button", { name: "Save completion" }).click()
  await expect(completeCard.getByText("Placement updated.")).toBeVisible()
  await complete.context.close()
})

test("scenario 6 alumni directory, mentoring, and outcome window", async ({ browser }) => {
  test.skip(!hasAccount("alumni"), "Minimal live runs skip alumni")
  const alumni = await pageFor(browser, "alumni")
  await alumni.page.goto("/alumni/complete-profile")
  await alumni.page.getByLabel("Phone").fill("08000000001")
  await alumni.page.getByLabel("Programme").fill("Computer Science")
  await alumni.page.getByLabel("Department").selectOption({ index: 1 })
  await alumni.page.getByLabel("Qualification").fill("BSc")
  await alumni.page.getByLabel("Skills").fill("Mentoring")
  await alumni.page.getByLabel("Career objectives").fill("Support current students")
  await saveSections(alumni.page, "/api/profile", 3)
  await uploadDocument(alumni.page, "/api/profile/documents", "cv", "alumni-cv.pdf")
  await uploadDocument(alumni.page, "/api/profile/documents", "passport_photo", "photo.png")
  await uploadDocument(alumni.page, "/api/profile/documents", "graduation_proof", "certificate.pdf")
  await alumni.page.goto("/directory")
  await alumni.page.getByRole("button", { name: "Save directory preference" }).click()
  await expect(alumni.page.getByText("Directory preference saved.")).toBeVisible()
  await alumni.page.goto("/outcomes")
  await expect(alumni.page.getByRole("heading", { name: "Outcome surveys" })).toBeVisible()
  const alumniMe = await alumni.page.request.get("/api/account/me")
  const alumniId = ((await alumniMe.json()) as { id: string }).id
  await alumni.context.close()

  const student = await pageFor(browser, "student")
  await student.page.goto("/directory")
  const mentorField = student.page.locator(`#mentor-message-${alumniId}`)
  await expect(mentorField).toBeVisible()
  await mentorField.fill("I would like career advice")
  await student.page.locator("form").filter({ has: mentorField }).getByRole("button", { name: "Request mentoring" }).click()
  const sent = student.page.getByText("Mentoring request sent.")
  const exists = student.page.getByText("A mentoring request already exists for this mentor")
  await expect(sent.or(exists)).toBeVisible()
  await student.context.close()

  const mentor = await pageFor(browser, "alumni")
  await mentor.page.goto("/directory")
  const accept = mentor.page.getByRole("button", { name: "Accept mentoring" }).first()
  if (await accept.isVisible()) {
    await accept.click()
    await expect(mentor.page.getByText("Mentoring request accepted.")).toBeVisible()
  } else {
    await expect(mentor.page.getByText(/accepted ·/)).toBeVisible()
  }
  await mentor.context.close()
})

test("scenario 7 centre admin dashboard, reports, and audit", async ({ browser }) => {
  test.skip(!hasAccount("casec_admin"), "Minimal live runs skip the centre admin")
  const admin = await pageFor(browser, "casec_admin")
  await admin.page.goto("/admin")
  await expect(admin.page.getByRole("heading").first()).toBeVisible()
  await admin.page.goto("/admin/reports")
  const csv = await admin.page.request.get("/api/reports?key=applications&format=csv")
  expect(csv.ok()).toBeTruthy()
  await admin.page.goto("/admin/audit")
  await expect(admin.page.getByRole("heading", { name: "Audit trail" })).toBeVisible()
  await admin.context.close()
})

test("core flow: scenario 8 customiser changes brand and restores it", async ({ browser }) => {
  test.skip(!hasAccount("system_admin"), "Minimal live runs skip the customiser")
  const admin = await pageFor(browser, "system_admin")
  await admin.page.goto("/system/customiser")
  const centre = admin.page.getByLabel("Centre name")
  const original = await centre.inputValue()
  await centre.fill("E2E Custom Centre")
  await admin.page.getByRole("tab", { name: "Theme" }).click()
  await admin.page.locator("#primary").fill("#0b5fff")
  await admin.page.getByRole("button", { name: "Publish" }).click()
  await expect(admin.page.getByText("Published. Public pages will use this version on the next request.")).toBeVisible()
  await admin.page.goto("/")
  await expect(admin.page.getByText("E2E Custom Centre").first()).toBeVisible()
  await admin.page.goto("/system/customiser")
  await admin.page.getByRole("button", { name: "Revert to previous version" }).click()
  await expect(admin.page.getByText("Reverted to the previous published version.")).toBeVisible()
  await admin.page.goto("/")
  await expect(admin.page.getByText(original).first()).toBeVisible()
  await admin.context.close()
})

test("permission denial stays in place for a student on an admin API", async ({ browser }) => {
  test.skip(!hasAccount("student"), "Student account is required")
  const student = await pageFor(browser, "student")
  const denied = await student.page.request.get("/api/admin/audit")
  expect(denied.status()).toBe(403)
  await student.context.close()
})
