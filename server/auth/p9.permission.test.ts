import { beforeEach, describe, expect, it } from "vitest"
import { GET as getReports } from "@/app/api/reports/route"
import { GET as getDashboard } from "@/app/api/dashboard/route"
import { POST as postContent } from "@/app/api/content/route"
import { ROLES, type Role } from "@/server/auth/roles"
import { createPortalUser } from "@/server/services/accounts"
import { signInHeaders } from "@/test/auth-headers"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"

describe("P9 permission matrix", () => {
  beforeEach(async () => {
    await resetKernelTables()
    for (const role of ROLES) {
      await createPortalUser({
        email: `${role}-p9@example.edu`,
        password: PASSWORD,
        fullName: role,
        role,
      })
    }
  })

  it.each(ROLES)("reports for %s", async (role: Role) => {
    const headers = await signInHeaders(`${role}-p9@example.edu`, PASSWORD)
    const response = await getReports(
      new Request("http://localhost:3000/api/reports?key=users", { headers }),
    )
    expect(response.status).toBe(role === "casec_admin" || role === "system_admin" ? 200 : 403)
  })

  it.each(ROLES)("dashboard for %s", async (role: Role) => {
    const headers = await signInHeaders(`${role}-p9@example.edu`, PASSWORD)
    const response = await getDashboard(
      new Request("http://localhost:3000/api/dashboard", { headers }),
    )
    expect(response.status).toBe(200)
  })

  it.each(ROLES)("content publish for %s", async (role: Role) => {
    const headers = await signInHeaders(`${role}-p9@example.edu`, PASSWORD)
    headers.set("content-type", "application/json")
    const response = await postContent(
      new Request("http://localhost:3000/api/content", {
        method: "POST",
        headers,
        body: JSON.stringify({
          kind: "announcement",
          title: "Notice",
          body: "Body",
          audience: "public",
        }),
      }),
    )
    expect(response.status).toBe(role === "casec_admin" || role === "system_admin" ? 201 : 403)
  })
})
