import { beforeEach, describe, expect, it } from "vitest"
import { DEFAULT_ROLE_PERMISSIONS } from "@/server/auth/permissions"
import { createPortalUser, listPermissionsForRole } from "@/server/services/accounts"
import { resetKernelTables } from "@/test/helpers"

describe("permission gates", () => {
  beforeEach(async () => {
    await resetKernelTables()
  })

  it("does not grant a student administrative permissions", async () => {
    await createPortalUser({
      email: "student-perm@example.edu",
      password: "Campus#Portal9",
      fullName: "Student",
      role: "student",
    })
    const permissions = await listPermissionsForRole("student")
    expect(permissions).not.toContain("admin.access")
    expect(permissions).not.toContain("settings.read")
    expect(permissions).not.toContain("system.access")
    expect(DEFAULT_ROLE_PERMISSIONS.employer).not.toContain("admin.access")
  })
})
