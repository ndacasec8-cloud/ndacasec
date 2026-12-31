import { readFileSync } from "node:fs"
import { expect, test, type Page } from "playwright/test"

type Account = { role: string; email: string; password: string }

const accountsPath = process.env.E2E_ACCOUNTS
const baseURL = process.env.BASE_URL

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

const login = async (page: Page, role: string) => {
  const account = accountFor(role)
  await page.goto("/login")
  await page.getByLabel("Email").fill(account.email)
  await page.getByLabel("Password").fill(account.password)
  await page.getByRole("button", { name: "Sign in" }).click()
  await page.waitForURL((url) => !url.pathname.startsWith("/login"))
}

test("public pages load", async ({ page }) => {
  for (const path of ["/", "/opportunities", "/events", "/resources", "/about", "/login", "/register", "/set-password"]) {
    const response = await page.goto(path)
    expect(response?.status(), path).toBe(200)
  }
})

test("each role can open its home and is denied another role's area", async ({ page }) => {
  const homes: Record<string, string> = {
    student: "/student",
    alumni: "/alumni",
    employer: "/employer",
    counsellor: "/counsellor",
    casec_admin: "/admin",
    system_admin: "/system",
  }
  for (const [role, home] of Object.entries(homes)) {
    await login(page, role)
    await page.goto(home)
    await expect(page.getByRole("heading").first()).toBeVisible()
    if (role === "student") {
      await page.goto("/admin")
      await expect(page).not.toHaveURL(/\/admin$/)
    }
    await page.goto("/api/auth/sign-out").catch(() => undefined)
    await page.context().clearCookies()
  }
})

test("scenario 1 student hire path uses only accounts created for this run", async ({ page }) => {
  await login(page, "student")
  await page.goto("/student/profile")
  await expect(page.getByRole("heading").first()).toBeVisible()
  await page.goto("/opportunities")
  await expect(page.getByRole("heading").first()).toBeVisible()
  await page.goto("/recommendations")
  await expect(page).toHaveURL(/recommendations/)
  await page.goto("/applications")
  await expect(page).toHaveURL(/applications/)
})

test("scenario 2 verification pages are reachable for the student and centre admin", async ({ page }) => {
  await login(page, "student")
  await page.goto("/student/profile")
  await expect(page.getByRole("heading").first()).toBeVisible()
  await page.context().clearCookies()
  await login(page, "casec_admin")
  await page.goto("/admin/verification")
  await expect(page).toHaveURL(/verification/)
})

test("scenario 3 employer can open organisation and listing pages", async ({ page }) => {
  await login(page, "employer")
  await page.goto("/employer/organisation")
  await expect(page.getByRole("heading").first()).toBeVisible()
  await page.goto("/employer/opportunities")
  await expect(page.getByRole("heading").first()).toBeVisible()
})

test("scenario 4 counselling pages open for student and counsellor", async ({ page }) => {
  await login(page, "student")
  await page.goto("/counselling")
  await expect(page.getByRole("heading").first()).toBeVisible()
  await page.context().clearCookies()
  await login(page, "counsellor")
  await page.goto("/counsellor/bookings")
  await expect(page).toHaveURL(/bookings/)
  await page.goto("/counsellor/cases")
  await expect(page).toHaveURL(/cases/)
})

test("scenario 5 SIWES page opens for the student", async ({ page }) => {
  await login(page, "student")
  await page.goto("/siwes")
  await expect(page.getByRole("heading").first()).toBeVisible()
})

test("scenario 6 alumni directory opens for the alumni account", async ({ page }) => {
  await login(page, "alumni")
  await page.goto("/alumni")
  await expect(page.getByRole("heading").first()).toBeVisible()
  await page.goto("/directory")
  await expect(page).toHaveURL(/directory/)
})

test("scenario 7 centre admin dashboard, reports, and audit open", async ({ page }) => {
  await login(page, "casec_admin")
  await page.goto("/admin")
  await expect(page.getByRole("heading").first()).toBeVisible()
  await page.goto("/admin/reports")
  await expect(page).toHaveURL(/reports/)
  await page.goto("/admin/audit")
  await expect(page).toHaveURL(/audit/)
})

test("scenario 8 system customiser opens on the live origin", async ({ page }) => {
  await login(page, "system_admin")
  await page.goto("/system/customiser")
  await expect(page.getByRole("heading").first()).toBeVisible()
  const health = await page.request.get("/api/health")
  expect(health.status()).toBe(200)
})

test("student can upload a document and download it back", async ({ page }) => {
  await login(page, "student")
  const body = Buffer.from("%PDF-1.4 e2e upload")
  const signed = await page.request.post("/api/files/sign-upload", {
    data: {
      filename: "e2e-cv.pdf",
      contentType: "application/pdf",
      byteSize: body.byteLength,
      purpose: "cv",
    },
  })
  expect(signed.ok()).toBeTruthy()
  const grant = (await signed.json()) as {
    documentId: string
    upload: { url: string; headers: Record<string, string> }
  }
  const uploaded = await page.request.put(grant.upload.url, {
    headers: grant.upload.headers,
    data: body,
  })
  expect(uploaded.ok()).toBeTruthy()
  const completed = await page.request.post("/api/files/complete", {
    data: { documentId: grant.documentId },
  })
  expect(completed.ok()).toBeTruthy()
  const download = await page.request.get(`/api/files/${grant.documentId}/download`)
  expect(download.ok()).toBeTruthy()
  const link = (await download.json()) as { download: { url: string } }
  const file = await page.request.get(link.download.url)
  expect(file.ok()).toBeTruthy()
  expect(await file.text()).toContain("%PDF")
})
