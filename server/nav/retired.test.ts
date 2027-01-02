import { describe, expect, it } from "vitest"
import { isRetiredNavItem, withoutRetiredNav } from "@/server/nav/retired"

describe("retired nav", () => {
  it("drops RUN-LAS hrefs and labels from overlay nav", () => {
    const items = withoutRetiredNav([
      { href: "/", label: "Home" },
      { href: "/run-las", label: "RUN-LAS" },
      { href: "/about", label: "About" },
      { href: "/resources", label: "Resources" },
    ])
    expect(items.map((item) => item.href)).toEqual(["/", "/about", "/resources"])
    expect(isRetiredNavItem({ href: "/cv-builder", label: "Builder" })).toBe(true)
    expect(isRetiredNavItem({ href: "/about", label: "RUN-LAS" })).toBe(true)
  })
})
