import { describe, expect, it } from "vitest"
import { applyOptimisticSetting } from "@/ui/settings-toggle"

describe("settings checkbox", () => {
  it("keeps a verification toggle checked before the save returns", () => {
    const next = applyOptimisticSetting(
      { studentVerificationRequired: false },
      "studentVerificationRequired",
      true,
    )
    expect(next.studentVerificationRequired).toBe(true)
  })
})
