import { beforeEach, describe, expect, it } from "vitest"
import { GET as getSiwes } from "@/app/api/siwes/route"
import { GET as getDirectory } from "@/app/api/directory/route"
import { GET as getReadiness } from "@/app/api/readiness/route"
import { GET as getOutcomes } from "@/app/api/outcomes/route"
import { GET as getMentoring, POST as postMentoring } from "@/app/api/mentoring/route"
import { ROLES, type Role } from "@/server/auth/roles"
import { createPortalUser } from "@/server/services/accounts"
import { signInHeaders } from "@/test/auth-headers"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"

describe("P8 permission matrix", () => {
  beforeEach(async () => {
    await resetKernelTables()
    for (const role of ROLES) {
      await createPortalUser({
        email: `${role}-p8@example.edu`,
        password: PASSWORD,
        fullName: role,
        role,
      })
    }
  })

  it.each(ROLES)("SIWES list for %s", async (role: Role) => {
    const headers = await signInHeaders(`${role}-p8@example.edu`, PASSWORD)
    const response = await getSiwes(new Request("http://localhost:3000/api/siwes", { headers }))
    const allowed = role === "student" || role === "employer" || role === "casec_admin" || role === "system_admin"
    expect(response.status).toBe(allowed ? 200 : 403)
  })

  it.each(ROLES)("directory search for %s", async (role: Role) => {
    const headers = await signInHeaders(`${role}-p8@example.edu`, PASSWORD)
    const response = await getDirectory(
      new Request("http://localhost:3000/api/directory", { headers }),
    )
    const allowed = role === "student" || role === "alumni" || role === "casec_admin" || role === "system_admin"
    expect(response.status).toBe(allowed ? 200 : 403)
  })

  it.each(ROLES)("readiness for %s", async (role: Role) => {
    const headers = await signInHeaders(`${role}-p8@example.edu`, PASSWORD)
    const response = await getReadiness(
      new Request("http://localhost:3000/api/readiness", { headers }),
    )
    if (role === "student" || role === "casec_admin" || role === "system_admin") expect(response.status).toBe(200)
    else expect(response.status).toBe(404)
  })

  it.each(ROLES)("outcome summary for %s", async (role: Role) => {
    const headers = await signInHeaders(`${role}-p8@example.edu`, PASSWORD)
    const response = await getOutcomes(
      new Request("http://localhost:3000/api/outcomes", { headers }),
    )
    expect(response.status).toBe(role === "casec_admin" || role === "system_admin" || role === "alumni" ? 200 : 404)
  })

  it.each(ROLES)("mentoring list for %s", async (role: Role) => {
    const headers = await signInHeaders(`${role}-p8@example.edu`, PASSWORD)
    const response = await getMentoring(
      new Request("http://localhost:3000/api/mentoring", { headers }),
    )
    expect(response.status).toBe(role === "student" || role === "alumni" ? 200 : 403)
  })

  it("lets a student request mentoring", async () => {
    const headers = await signInHeaders("student-p8@example.edu", PASSWORD)
    const response = await postMentoring(
      new Request("http://localhost:3000/api/mentoring", {
        method: "POST",
        headers,
        body: JSON.stringify({
          mentorAccountId: "00000000-0000-4000-8000-000000000001",
          message: "Please mentor me",
        }),
      }),
    )
    expect(response.status).not.toBe(403)
  })
})
