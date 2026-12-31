import { describe, expect, it } from "vitest"
import { nextWorkerDelay, workerErrorFields } from "@/server/jobs/backoff"

describe("worker backoff", () => {
  it("doubles the delay after a failure and caps it", () => {
    expect(nextWorkerDelay({ failed: true, currentDelayMs: 2000 })).toBe(4000)
    expect(nextWorkerDelay({ failed: true, currentDelayMs: 20000 })).toBe(30000)
    expect(nextWorkerDelay({ failed: false, currentDelayMs: 16000 })).toBe(2000)
  })

  it("logs the error message and code without extra fields", () => {
    const error = Object.assign(new Error("relation does not exist"), { code: "42P01" })
    expect(workerErrorFields(error)).toEqual({
      error: "relation does not exist",
      code: "42P01",
    })
  })
})
