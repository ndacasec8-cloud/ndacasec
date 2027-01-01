import { describe, expect, it } from "vitest"
import { DEFAULT_ROLE_PERMISSIONS } from "./permissions"

describe("permission matrix", () => {
  it("does not give students administrative access", () => {
    expect(DEFAULT_ROLE_PERMISSIONS.student).not.toContain("admin.access")
    expect(DEFAULT_ROLE_PERMISSIONS.student).not.toContain("settings.write")
    expect(DEFAULT_ROLE_PERMISSIONS.student).not.toContain("audit.read")
    expect(DEFAULT_ROLE_PERMISSIONS.student).toContain("mentoring.self")
  })

  it("gives system administrators configuration permissions", () => {
    expect(DEFAULT_ROLE_PERMISSIONS.system_admin).toContain("settings.write")
    expect(DEFAULT_ROLE_PERMISSIONS.system_admin).toContain("roles.manage")
  })

  it("gives centre administrators audit access without settings write", () => {
    expect(DEFAULT_ROLE_PERMISSIONS.casec_admin).toContain("audit.read")
    expect(DEFAULT_ROLE_PERMISSIONS.casec_admin).not.toContain("settings.write")
  })
})
