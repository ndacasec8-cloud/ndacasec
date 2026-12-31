import { describe, expect, it } from "vitest"
import { redactRecord } from "./log"

describe("log redaction", () => {
  it("removes passwords and tokens from structured fields", () => {
    expect(
      redactRecord({
        email: "user@example.edu",
        password: "Campus#Portal9",
        resetToken: "abc",
      }),
    ).toEqual({
      email: "user@example.edu",
      password: "[redacted]",
      resetToken: "[redacted]",
    })
  })
})
