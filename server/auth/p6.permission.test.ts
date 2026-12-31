import { beforeEach, describe, expect, it } from "vitest"
import { GET as getNotifications } from "@/app/api/notifications/route"
import { GET as getRecommendations } from "@/app/api/recommendations/route"
import { GET as getSavedJobs } from "@/app/api/saved-jobs/route"
import { ROLES, type Role } from "@/server/auth/roles"
import { createPortalUser } from "@/server/services/accounts"
import { signInHeaders } from "@/test/auth-headers"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"

describe("P6 permission matrix", () => {
  beforeEach(async () => {
    await resetKernelTables()
    for (const role of ROLES) {
      await createPortalUser({
        email: `${role}-p6@example.edu`,
        password: PASSWORD,
        fullName: role,
        role,
      })
    }
  })

  it.each(ROLES)("notification history for %s", async (role: Role) => {
    const headers = await signInHeaders(`${role}-p6@example.edu`, PASSWORD)
    const response = await getNotifications(
      new Request("http://localhost:3000/api/notifications", { headers }),
    )
    expect(response.status).toBe(200)
  })

  it.each(ROLES)("saved jobs for %s", async (role: Role) => {
    const headers = await signInHeaders(`${role}-p6@example.edu`, PASSWORD)
    const response = await getSavedJobs(
      new Request("http://localhost:3000/api/saved-jobs", { headers }),
    )
    expect(response.status).toBe(role === "student" || role === "alumni" ? 200 : 403)
  })

  it.each(ROLES)("recommendations for %s", async (role: Role) => {
    const headers = await signInHeaders(`${role}-p6@example.edu`, PASSWORD)
    const response = await getRecommendations(
      new Request("http://localhost:3000/api/recommendations", { headers }),
    )
    expect(response.status).toBe(role === "student" || role === "alumni" ? 200 : 403)
  })
})
