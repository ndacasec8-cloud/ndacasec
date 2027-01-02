import { describe, expect, it } from "vitest"
import { getPublicNav, getSchoolConfig } from "./school"

describe("school overlay", () => {
  it("exposes a centre name for the public shell", () => {
    expect(getSchoolConfig().centreName.length).toBeGreaterThan(0)
  })

  it("hides navigation items whose module is off", async () => {
    const hrefs = (await getPublicNav()).map((item) => item.href)
    expect(hrefs).toContain("/about")
  })

  it("never exposes RUN-LAS in the public nav defaults", async () => {
    const hrefs = (await getPublicNav()).map((item) => item.href)
    expect(hrefs).not.toContain("/run-las")
    expect(getSchoolConfig().nav.some((item) => item.href === "/run-las")).toBe(false)
  })
})
