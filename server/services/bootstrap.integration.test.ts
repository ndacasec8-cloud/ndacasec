import { eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"
import { bootstrapSystemAdmin } from "@/server/services/bootstrap"
import { setImportedPassword } from "@/server/services/migration"
import { getDb } from "@/server/db/client"
import { accounts, auditLogs, notificationJobs, passwordSetupTokens } from "@/server/db/schema"
import { resetKernelTables } from "@/test/helpers"

describe("system administrator bootstrap", () => {
  beforeEach(async () => {
    await resetKernelTables()
  })

  it("creates the administrator without a password and queues one setup email", async () => {
    const first = await bootstrapSystemAdmin({
      email: "owner@example.edu",
      fullName: "System Owner",
    })
    expect(first.created).toBe(true)
    const db = getDb()
    const admins = await db.select().from(accounts).where(eq(accounts.role, "system_admin"))
    expect(admins).toHaveLength(1)
    const tokens = await db.select().from(passwordSetupTokens)
    expect(tokens).toHaveLength(1)
    const jobs = await db.select().from(notificationJobs)
    expect(jobs.some((job) => job.jobType === "send_email")).toBe(true)
    const audits = await db.select().from(auditLogs)
    expect(audits.some((row) => row.action === "admin.bootstrapped")).toBe(true)

    const second = await bootstrapSystemAdmin({
      email: "owner@example.edu",
      fullName: "System Owner",
    })
    expect(second.created).toBe(false)
    expect(second.emailed).toBe(false)
    const tokensAfter = await db.select().from(passwordSetupTokens)
    expect(tokensAfter).toHaveLength(1)
    const jobsAfter = await db.select().from(notificationJobs)
    expect(jobsAfter.filter((job) => job.jobType === "send_email")).toHaveLength(
      jobs.filter((job) => job.jobType === "send_email").length,
    )
  })

  it("lets the administrator finish setup from the one-time token", async () => {
    await bootstrapSystemAdmin({
      email: "setup-owner@example.edu",
      fullName: "System Owner",
    })
    const db = getDb()
    const [job] = await db.select().from(notificationJobs)
    const href = String((job?.payload as { href?: string } | undefined)?.href ?? "")
    const token = new URL(href).searchParams.get("token")
    expect(token).toBeTruthy()
    await setImportedPassword(token ?? "", "Campus#Portal9")
    await expect(setImportedPassword(token ?? "", "Campus#Portal9")).rejects.toThrow(
      "Invitation is invalid or expired",
    )
  })
})
