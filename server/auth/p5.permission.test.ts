import { beforeEach, describe, expect, it } from "vitest"
import { GET as getApplications } from "@/app/api/applications/route"
import { GET as getAdminApplications } from "@/app/api/admin/applications/route"
import { GET as getEmployerInbox } from "@/app/api/employer/opportunities/[id]/applications/route"
import { GET as getInterviews } from "@/app/api/interviews/route"
import { ROLES, type Role } from "@/server/auth/roles"
import { createPortalUser } from "@/server/services/accounts"
import { signInHeaders } from "@/test/auth-headers"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"

describe("P5 permission matrix", () => {
  beforeEach(async () => {
    await resetKernelTables()
    for (const role of ROLES) {
      await createPortalUser({
        email: `${role}-p5@example.edu`,
        password: PASSWORD,
        fullName: role,
        role,
      })
    }
  })

  it.each(ROLES)("own applications list for %s", async (role: Role) => {
    const headers = await signInHeaders(`${role}-p5@example.edu`, PASSWORD)
    const response = await getApplications(
      new Request("http://localhost:3000/api/applications", { headers }),
    )
    expect(response.status).toBe(role === "student" || role === "alumni" ? 200 : 403)
  })

  it.each(ROLES)("admin application oversight for %s", async (role: Role) => {
    const headers = await signInHeaders(`${role}-p5@example.edu`, PASSWORD)
    const response = await getAdminApplications(
      new Request("http://localhost:3000/api/admin/applications", { headers }),
    )
    expect(response.status).toBe(role === "casec_admin" || role === "system_admin" ? 200 : 403)
  })

  it.each(ROLES)("employer application inbox for %s", async (role: Role) => {
    const headers = await signInHeaders(`${role}-p5@example.edu`, PASSWORD)
    const response = await getEmployerInbox(
      new Request(
        "http://localhost:3000/api/employer/opportunities/00000000-0000-4000-8000-000000000001/applications",
        { headers },
      ),
      { params: Promise.resolve({ id: "00000000-0000-4000-8000-000000000001" }) },
    )
    expect(response.status).toBe(role === "employer" ? 404 : 403)
  })

  it.each(ROLES)("own interviews list for %s", async (role: Role) => {
    const headers = await signInHeaders(`${role}-p5@example.edu`, PASSWORD)
    const response = await getInterviews(
      new Request("http://localhost:3000/api/interviews", { headers }),
    )
    expect(response.status).toBe(role === "student" || role === "alumni" ? 200 : 403)
  })
})
