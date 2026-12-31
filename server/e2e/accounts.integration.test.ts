import { eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"
import { createPortalUser } from "@/server/services/accounts"
import { cleanupE2eAccounts, createE2eAccounts } from "@/server/e2e/accounts"
import { getDb } from "@/server/db/client"
import { accounts } from "@/server/db/schema"
import { resetKernelTables } from "@/test/helpers"

describe("E2E account cleanup", () => {
  beforeEach(async () => {
    await resetKernelTables()
  })

  it("deletes tagged E2E accounts and leaves ordinary accounts", async () => {
    const ordinary = await createPortalUser({
      email: "ordinary@example.edu",
      password: "Campus#Portal9",
      fullName: "Ordinary Student",
      role: "student",
    })
    await createE2eAccounts("testrun")
    const result = await cleanupE2eAccounts()
    expect(result.accounts).toBe(6)
    const db = getDb()
    const remaining = await db.select().from(accounts)
    expect(remaining.map((row) => row.id)).toEqual([ordinary.id])
    const [kept] = await db.select().from(accounts).where(eq(accounts.id, ordinary.id))
    expect(kept?.email).toBe("ordinary@example.edu")
  })
})
