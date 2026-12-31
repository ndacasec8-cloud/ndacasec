import { describe, expect, it } from "vitest"
import { validatePassword } from "./password-policy"

describe("password policy", () => {
  it("accepts a password that meets every rule", () => {
    expect(validatePassword("Campus#Portal9")).toEqual({ ok: true })
  })

  it("rejects short passwords", () => {
    expect(validatePassword("Ab1!short").ok).toBe(false)
  })

  it("rejects passwords without a symbol", () => {
    expect(validatePassword("CampusPortal9").ok).toBe(false)
  })

  it("rejects common passwords", () => {
    expect(validatePassword("Password1!").ok).toBe(false)
  })

  it("rejects passwords that contain the email local part", () => {
    expect(validatePassword("AdaAdmin#99", "adaadmin@example.edu").ok).toBe(false)
  })
})
