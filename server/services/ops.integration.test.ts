import { eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"
import { createPortalUser } from "@/server/services/accounts"
import { listBackups, readBackupFile, runDatabaseBackup } from "@/server/services/backups"
import { getMonitoringSnapshot } from "@/server/services/monitoring"
import { buildReport, exportReportPdf } from "@/server/services/reports"
import { getDb } from "@/server/db/client"
import { accounts, outcomeSurveys } from "@/server/db/schema"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"

describe("reports, monitoring, and backups", () => {
  beforeEach(async () => {
    await resetKernelTables()
  })

  it("totals graduate outcomes by department and year and returns every row", async () => {
    const admin = await createPortalUser({
      email: "report-admin@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    const graduate = await createPortalUser({
      email: "report-grad@example.edu",
      password: PASSWORD,
      fullName: "Graduate",
      role: "alumni",
    })
    const db = getDb()
    await db
      .update(accounts)
      .set({ department: "Computer Science", graduationYear: 2026 })
      .where(eq(accounts.id, graduate.id))
    await db.insert(outcomeSurveys).values({
      accountId: graduate.id,
      wave: "6m",
      opensAt: new Date(),
      closesAt: new Date(Date.now() + 86400000),
      destination: "employed",
      submittedAt: new Date(),
    })
    const report = await buildReport(admin, "outcomes", { department: "Computer Science", year: "2026" })
    expect(report.total).toBe(1)
    expect(report.rows[0]?.year).toBe(2026)
    expect(report.summary?.[0]).toMatchObject({ department: "Computer Science", year: "2026", total: 1 })
    const pdf = new TextDecoder().decode(await exportReportPdf(admin, "outcomes", { year: "2026" }))
    expect(pdf).toContain("Graduate")
    expect(pdf).toContain("Computer Science")
  })

  it("records a backup dump and lets a system administrator download it", async () => {
    const admin = await createPortalUser({
      email: "backup-admin@example.edu",
      password: PASSWORD,
      fullName: "System",
      role: "system_admin",
    })
    const centre = await createPortalUser({
      email: "backup-centre@example.edu",
      password: PASSWORD,
      fullName: "Centre",
      role: "casec_admin",
    })
    const backup = await runDatabaseBackup({ actor: admin })
    expect(backup.status).toBe("completed")
    expect(backup.byteSize).toBeGreaterThan(100)
    const file = await readBackupFile({ actor: admin, id: backup.id })
    expect(new TextDecoder().decode(file.bytes)).toContain("PostgreSQL database dump")
    expect((await listBackups(admin)).some((row) => row.id === backup.id)).toBe(true)
    await expect(listBackups(centre)).rejects.toThrow("Backup not found")
    const snapshot = await getMonitoringSnapshot(centre)
    expect(snapshot.database).toBe("up")
    expect(snapshot.lastBackup?.status).toBe("completed")
  })
})
