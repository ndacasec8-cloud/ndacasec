import { beforeEach, describe, expect, it } from "vitest"
import { GET as getSlots } from "@/app/api/counselling/slots/route"
import { GET as getCaseNotes } from "@/app/api/case-notes/route"
import { GET as getAtRisk } from "@/app/api/at-risk/route"
import { GET as getCvs } from "@/app/api/cvs/route"
import { GET as getClinic } from "@/app/api/clinic/route"
import { ROLES, type Role } from "@/server/auth/roles"
import { createPortalUser } from "@/server/services/accounts"
import { signInHeaders } from "@/test/auth-headers"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"

describe("P7 permission matrix", () => {
  beforeEach(async () => {
    await resetKernelTables()
    for (const role of ROLES) {
      await createPortalUser({
        email: `${role}-p7@example.edu`,
        password: PASSWORD,
        fullName: role,
        role,
      })
    }
  })

  it.each(ROLES)("counselling slots for %s", async (role: Role) => {
    const headers = await signInHeaders(`${role}-p7@example.edu`, PASSWORD)
    const response = await getSlots(
      new Request("http://localhost:3000/api/counselling/slots", { headers }),
    )
    const allowed = role === "student" || role === "alumni" || role === "counsellor" || role === "casec_admin" || role === "system_admin"
    expect(response.status).toBe(allowed ? 200 : 403)
  })

  it.each(ROLES)("case notes for %s", async (role: Role) => {
    const headers = await signInHeaders(`${role}-p7@example.edu`, PASSWORD)
    const response = await getCaseNotes(
      new Request(
        "http://localhost:3000/api/case-notes?subjectAccountId=00000000-0000-4000-8000-000000000001",
        { headers },
      ),
    )
    expect(response.status).toBe(role === "counsellor" || role === "casec_admin" || role === "system_admin" ? 404 : 403)
  })

  it.each(ROLES)("at-risk list for %s", async (role: Role) => {
    const headers = await signInHeaders(`${role}-p7@example.edu`, PASSWORD)
    const response = await getAtRisk(new Request("http://localhost:3000/api/at-risk", { headers }))
    expect(response.status).toBe(role === "counsellor" || role === "casec_admin" || role === "system_admin" ? 200 : 403)
  })

  it.each(ROLES)("CV builder for %s", async (role: Role) => {
    const headers = await signInHeaders(`${role}-p7@example.edu`, PASSWORD)
    const response = await getCvs(new Request("http://localhost:3000/api/cvs", { headers }))
    expect(response.status).toBe(role === "student" || role === "alumni" ? 200 : 403)
  })

  it.each(ROLES)("CV clinic for %s", async (role: Role) => {
    const headers = await signInHeaders(`${role}-p7@example.edu`, PASSWORD)
    const response = await getClinic(new Request("http://localhost:3000/api/clinic", { headers }))
    const allowed =
      role === "student" || role === "alumni" || role === "counsellor" || role === "casec_admin" || role === "system_admin"
    expect(response.status).toBe(allowed ? 200 : 403)
  })
})
