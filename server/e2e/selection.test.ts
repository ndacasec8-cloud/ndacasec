import { describe, expect, it } from "vitest"
import {
  e2eEmail,
  isE2eAccount,
  isE2eOrganisation,
} from "@/server/e2e/selection"

describe("E2E account selection", () => {
  it("selects only tagged Resend test accounts", () => {
    expect(
      isE2eAccount({
        email: e2eEmail("student", "abc123"),
        preferences: { e2e: true },
      }),
    ).toBe(true)
  })

  it("never selects a normal account or an untagged lookalike", () => {
    expect(
      isE2eAccount({
        email: "student@example.edu",
        preferences: { e2e: true },
      }),
    ).toBe(false)
    expect(
      isE2eAccount({
        email: e2eEmail("student", "abc123"),
        preferences: {},
      }),
    ).toBe(false)
    expect(
      isE2eOrganisation({
        name: "Campus Employer",
        officialEmail: e2eEmail("employer", "abc123"),
      }),
    ).toBe(false)
  })
})
