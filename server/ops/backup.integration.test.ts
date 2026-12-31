import { execFile } from "node:child_process"
import { promisify } from "node:util"
import { describe, expect, it } from "vitest"
import { createPortalUser } from "@/server/services/accounts"
import { resetKernelTables } from "@/test/helpers"

const execFileAsync = promisify(execFile)

describe("P10 backup and restore", () => {
  it("records a restore test against Postgres", async () => {
    await resetKernelTables()
    await createPortalUser({
      email: "backup-user@example.edu",
      password: "Campus#Portal9",
      fullName: "Backup User",
      role: "student",
    })
    const { stdout } = await execFileAsync("bash", ["scripts/backup-restore.sh", "--restore-test"], {
      env: {
        ...process.env,
        DATABASE_URL: process.env.DATABASE_URL ?? "postgresql://casec:casec@127.0.0.1:5432/casec",
      },
    })
    expect(stdout).toContain("Restore test recovered")
    expect(stdout).toMatch(/account rows/)
  }, 60000)
})
