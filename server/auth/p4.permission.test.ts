import { beforeEach, describe, expect, it } from "vitest"
import { GET as getEmployers } from "@/app/api/admin/employers/route"
import { GET as getAdminOpps } from "@/app/api/admin/opportunities/route"
import { ROLES, type Role } from "@/server/auth/roles"
import { createPortalUser } from "@/server/services/accounts"
import { signInHeaders } from "@/test/auth-headers"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"

describe("P4 permission matrix", () => {
  beforeEach(async () => {
    await resetKernelTables()
    for (const role of ROLES) {
      await createPortalUser({
        email: `${role}-p4@example.edu`,
        password: PASSWORD,
        fullName: role,
        role,
      })
    }
  })

  it.each(ROLES)("employer admin queue for %s", async (role: Role) => {
    const headers = await signInHeaders(`${role}-p4@example.edu`, PASSWORD)
    const response = await getEmployers(
      new Request("http://localhost:3000/api/admin/employers", { headers }),
    )
    expect(response.status).toBe(role === "casec_admin" || role === "system_admin" ? 200 : 403)
  })

  it.each(ROLES)("opportunity admin queue for %s", async (role: Role) => {
    const headers = await signInHeaders(`${role}-p4@example.edu`, PASSWORD)
    const response = await getAdminOpps(
      new Request("http://localhost:3000/api/admin/opportunities", { headers }),
    )
    expect(response.status).toBe(role === "casec_admin" || role === "system_admin" ? 200 : 403)
  })
})
