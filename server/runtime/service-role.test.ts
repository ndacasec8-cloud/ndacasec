import { describe, expect, it } from "vitest"
import { resolveServiceRole, startCommandForRole } from "@/server/runtime/service-role"

describe("service role switch", () => {
  it("defaults to the web process when SERVICE_ROLE is unset or web", () => {
    expect(resolveServiceRole(undefined)).toBe("web")
    expect(resolveServiceRole("")).toBe("web")
    expect(resolveServiceRole("web")).toBe("web")
    expect(startCommandForRole(resolveServiceRole(undefined))).toBe("next")
  })

  it("selects the worker process when SERVICE_ROLE is worker", () => {
    expect(resolveServiceRole("worker")).toBe("worker")
    expect(resolveServiceRole("WORKER")).toBe("worker")
    expect(startCommandForRole("worker")).toBe("worker")
  })

  it("rejects an unknown SERVICE_ROLE", () => {
    expect(() => resolveServiceRole("cron")).toThrow("SERVICE_ROLE must be web or worker")
  })
})
