import { expect, test } from "playwright/test"

const email = process.env.CUSTOMISER_EMAIL
const password = process.env.CUSTOMISER_PASSWORD

test("customiser edits centre name and primary colour on the home page", async ({ page }) => {
  test.skip(!email || !password, "CUSTOMISER_EMAIL and CUSTOMISER_PASSWORD are required")
  await page.goto("/login")
  await page.getByLabel("Email").fill(email!)
  await page.getByRole("textbox", { name: "Password" }).fill(password!)
  await page.getByRole("button", { name: "Secure Login" }).click()
  await page.waitForURL((url) => !url.pathname.startsWith("/login"))

  await page.goto("/system/customiser")
  await page.getByRole("tab", { name: "Identity" }).click()
  const centre = page.getByLabel("Centre name")
  const originalCentre = await centre.inputValue()
  await centre.fill("E2E Custom Centre")
  await page.getByRole("tab", { name: "Theme" }).click()
  await page.getByLabel("Primary", { exact: true }).fill("#0b5fff")
  await page.getByRole("button", { name: "Publish" }).click()
  await expect(page.getByText("Published. Public pages will use this version on the next request.")).toBeVisible()

  await page.goto("/")
  await expect(page.getByText("E2E Custom Centre").first()).toBeVisible()
  const primary = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-primary").trim())
  expect(primary.toLowerCase()).toBe("#0b5fff")

  await page.goto("/system/customiser")
  await page.getByRole("button", { name: "Reset to school defaults" }).click()
  await expect(page.getByText("Reset to the school defaults.")).toBeVisible()
  await page.goto("/")
  await expect(page.getByText(originalCentre).first()).toBeVisible()
})
