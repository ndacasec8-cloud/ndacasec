import { beforeEach, describe, expect, it } from "vitest"
import { ROLES, type Role } from "@/server/auth/roles"
import { ACCESS_MAP, buildRouteInventory, listRouteFiles } from "@/server/auth/route-inventory"
import { createPortalUser } from "@/server/services/accounts"
import { signInHeaders } from "@/test/auth-headers"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"

const loadHandler = async (file: string) => {
  const imported = (await import(`@/app/${file}/route`)) as {
    GET?: (request: Request, context?: { params: Promise<Record<string, string>> }) => Promise<Response>
  }
  return imported.GET
}

describe("P10 route inventory and authorisation sweep", () => {
  beforeEach(async () => {
    await resetKernelTables()
    for (const role of ROLES) {
      await createPortalUser({
        email: `${role}-p10@example.edu`,
        password: PASSWORD,
        fullName: role,
        role,
      })
    }
  })

  it("inventories every API route", async () => {
    const files = await listRouteFiles()
    expect(files.length).toBeGreaterThan(50)
    for (const file of files) {
      expect(ACCESS_MAP[file], file).toBeTruthy()
    }
    const inventory = await buildRouteInventory()
    expect(inventory).toHaveLength(files.length)
  })

  it("denies anonymous callers on session routes and allows public routes", async () => {
    const inventory = await buildRouteInventory()
    for (const entry of inventory) {
      if (entry.file === "api/auth/[...all]") continue
      const handler = await loadHandler(entry.file)
      if (!handler) continue
      const response = await handler(
        new Request(`http://localhost:3000${entry.path}`),
        { params: Promise.resolve({ id: "00000000-0000-4000-8000-000000000001", accountId: "00000000-0000-4000-8000-000000000001" }) },
      )
      if (entry.access === "public") {
        expect(response.status, entry.file).not.toBe(401)
      } else {
        expect([401, 403], entry.file).toContain(response.status)
      }
    }
  })

  it.each(ROLES)("enforces allowed and denied roles for %s", async (role: Role) => {
    const headers = await signInHeaders(`${role}-p10@example.edu`, PASSWORD)
    const inventory = await buildRouteInventory()
    const mismatches: string[] = []
    for (const entry of inventory) {
      if (entry.file.startsWith("api/auth") || entry.file.includes("memory-")) continue
      const handler = await loadHandler(entry.file)
      if (!handler) continue
      const response = await handler(
        new Request(`http://localhost:3000${entry.path}`, { headers }),
        { params: Promise.resolve({ id: "00000000-0000-4000-8000-000000000001", accountId: "00000000-0000-4000-8000-000000000001" }) },
      )
      const allowed =
        entry.access === "public" ||
        entry.access === "session" ||
        (Array.isArray(entry.access) && entry.access.includes(role))
      if (!allowed && response.status === 200) {
        mismatches.push(`${role} ${entry.file} unexpectedly allowed`)
      }
      if (allowed && response.status === 401) {
        mismatches.push(`${role} ${entry.file} unexpectedly unauthenticated`)
      }
    }
    expect(mismatches).toEqual([])
  })
})
