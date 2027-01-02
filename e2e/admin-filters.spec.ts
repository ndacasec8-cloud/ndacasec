import { expect, test } from "playwright/test"

const PASSWORD = "Campus#Portal9"

test("admin FilterToolbar search and clear all work on students", async ({ page }) => {
  await page.goto("/login")
  await page.getByLabel(/Email/i).fill("browser-admin@example.edu")
  await page.locator("#password").fill(PASSWORD)
  await page.getByRole("button", { name: /Secure Login|Sign in|Log in/i }).click()
  await page.waitForURL((url) => !url.pathname.startsWith("/login"))

  await page.goto("/admin/students")
  await expect(page.getByRole("searchbox").or(page.locator("#filter-toolbar-search"))).toBeVisible()
  const search = page.locator("#filter-toolbar-search")
  await search.fill("nobody-should-match-zz")
  await search.press("Enter")
  await expect(page).toHaveURL(/query=nobody-should-match-zz/)
  await expect(page.getByText(/Showing 0|Nobody found|No .*found/i).first()).toBeVisible()
  await page.getByRole("button", { name: "Clear all" }).click()
  await expect(page).not.toHaveURL(/query=/)
  await page.getByRole("button", { name: /Filters/i }).click()
  await expect(page.getByRole("dialog", { name: "Advanced filters" })).toBeVisible()
  await page.getByRole("button", { name: "Cancel" }).click()
  await expect(page.getByRole("dialog", { name: "Advanced filters" })).toHaveCount(0)
})
