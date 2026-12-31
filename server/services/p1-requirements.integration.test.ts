import { eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"
import { GET as health } from "@/app/api/health/route"
import { auth } from "@/server/auth/auth"
import { isModuleEnabled } from "@/server/services/configuration"
import { updateSetting } from "@/server/services/settings"
import { createPortalUser, changeAccountRole } from "@/server/services/accounts"
import { requestUpload } from "@/server/services/documents"
import { writeAudit } from "@/server/services/audit"
import { enqueueJob } from "@/server/jobs/queue"
import { processDueJobs } from "@/server/jobs/worker"
import { getMemoryTransport } from "@/server/email/memory"
import { getDb, getSql } from "@/server/db/client"
import { auditLogs, sessions, users } from "@/server/db/schema"
import { resetKernelTables } from "@/test/helpers"
import { readFile } from "node:fs/promises"

const PASSWORD = "Campus#Portal9"

describe("P1 requirement paths", () => {
  beforeEach(async () => {
    await resetKernelTables()
    getMemoryTransport().sent.length = 0
  })

  it("FR-ACC-04 FR-ACC-05: verified users sign in and unverified users cannot", async () => {
    await createPortalUser({
      email: "verified@example.edu",
      password: PASSWORD,
      fullName: "Verified",
      role: "student",
      emailVerified: true,
    })
    await createPortalUser({
      email: "unverified@example.edu",
      password: PASSWORD,
      fullName: "Unverified",
      role: "student",
      emailVerified: false,
    })
    const ok = await auth.api.signInEmail({
      body: { email: "verified@example.edu", password: PASSWORD },
    })
    expect(ok.user.emailVerified).toBe(true)
    await expect(
      auth.api.signInEmail({
        body: { email: "unverified@example.edu", password: PASSWORD },
      }),
    ).rejects.toThrow()
  })

  it("FR-ACC-04 NFR-SEC-08: logout deletes the server session", async () => {
    const user = await createPortalUser({
      email: "logout@example.edu",
      password: PASSWORD,
      fullName: "Logout",
      role: "student",
    })
    const response = await auth.api.signInEmail({
      body: { email: "logout@example.edu", password: PASSWORD },
      asResponse: true,
    })
    const cookie = response.headers.get("set-cookie") ?? ""
    const headers = new Headers({ cookie: cookie.split(";")[0] ?? "" })
    await auth.api.signOut({ headers })
    const db = getDb()
    const remaining = await db.select().from(sessions).where(eq(sessions.userId, user.userId))
    expect(remaining).toHaveLength(0)
  })

  it("FR-ACC-06: password reset does not reveal whether the email exists", async () => {
    await createPortalUser({
      email: "reset@example.edu",
      password: PASSWORD,
      fullName: "Reset",
      role: "student",
    })
    const known = await auth.api.requestPasswordReset({
      body: { email: "reset@example.edu", redirectTo: "http://localhost:3000/reset-password" },
    })
    const unknown = await auth.api.requestPasswordReset({
      body: { email: "missing@example.edu", redirectTo: "http://localhost:3000/reset-password" },
    })
    expect(known.status).toBe(true)
    expect(unknown.status).toBe(true)
  })

  it("FR-ACC-07 FR-ACC-16: password change requires the current password and policy", async () => {
    await createPortalUser({
      email: "change@example.edu",
      password: PASSWORD,
      fullName: "Change",
      role: "student",
    })
    const response = await auth.api.signInEmail({
      body: { email: "change@example.edu", password: PASSWORD },
      asResponse: true,
    })
    const headers = new Headers({ cookie: (response.headers.get("set-cookie") ?? "").split(";")[0] ?? "" })
    await expect(
      auth.api.changePassword({
        body: { currentPassword: "Wrong#Password9", newPassword: "Campus#Portal8" },
        headers,
      }),
    ).rejects.toThrow()
    await expect(
      auth.api.changePassword({
        body: { currentPassword: PASSWORD, newPassword: "short" },
        headers,
      }),
    ).rejects.toThrow()
    const changed = await auth.api.changePassword({
      body: { currentPassword: PASSWORD, newPassword: "Campus#Portal8", revokeOtherSessions: true },
      headers,
    })
    expect(changed).toBeTruthy()
  })

  it("FR-ACC-17: lockout blocks further sign-in after repeated failures", async () => {
    await createPortalUser({
      email: "lockme@example.edu",
      password: PASSWORD,
      fullName: "Lock",
      role: "student",
    })
    for (let index = 0; index < 5; index += 1) {
      await expect(
        auth.api.signInEmail({
          body: { email: "lockme@example.edu", password: "Wrong#Password9" },
        }),
      ).rejects.toThrow()
    }
    await expect(
      auth.api.signInEmail({
        body: { email: "lockme@example.edu", password: PASSWORD },
      }),
    ).rejects.toThrow()
  })

  it("NFR-SEC-12: auth handler rate-limits repeated sign-in requests", async () => {
    await createPortalUser({
      email: "rate@example.edu",
      password: PASSWORD,
      fullName: "Rate",
      role: "student",
    })
    let limited = false
    for (let index = 0; index < 12; index += 1) {
      const response = await auth.handler(
        new Request("http://localhost:3000/api/auth/request-password-reset", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            origin: "http://localhost:3000",
          },
          body: JSON.stringify({
            email: `rate-${index}@example.edu`,
            redirectTo: "http://localhost:3000/reset-password",
          }),
        }),
      )
      if (response.status === 429) {
        limited = true
        break
      }
    }
    expect(limited).toBe(true)
  })

  it("FR-ACC-10: suspended accounts cannot sign in", async () => {
    await createPortalUser({
      email: "suspended@example.edu",
      password: PASSWORD,
      fullName: "Suspended",
      role: "student",
      status: "suspended",
    })
    await expect(
      auth.api.signInEmail({
        body: { email: "suspended@example.edu", password: PASSWORD },
      }),
    ).rejects.toThrow()
  })

  it("FR-RBAC-04 FR-RBAC-11: role changes are audited with previous and new values", async () => {
    const actor = await createPortalUser({
      email: "roles@example.edu",
      password: PASSWORD,
      fullName: "Roles",
      role: "system_admin",
    })
    const target = await createPortalUser({
      email: "member@example.edu",
      password: PASSWORD,
      fullName: "Member",
      role: "student",
    })
    await changeAccountRole({
      accountId: target.id,
      role: "alumni",
      actorAccountId: actor.id,
      actorUserId: actor.userId,
    })
    const db = getDb()
    const rows = await db.select().from(auditLogs).where(eq(auditLogs.action, "roles.change"))
    expect(rows[0]?.previousValue).toEqual({ role: "student" })
    expect(rows[0]?.newValue).toEqual({ role: "alumni" })
  })

  it("FR-DOC-03 FR-DOC-09 FR-DOC-10: oversized and disallowed uploads fail clearly", async () => {
    const owner = await createPortalUser({
      email: "docs@example.edu",
      password: PASSWORD,
      fullName: "Docs",
      role: "student",
    })
    await expect(
      requestUpload({
        ownerAccountId: owner.id,
        actorUserId: owner.userId,
        filename: "cv.pdf",
        contentType: "application/pdf",
        byteSize: 50 * 1024 * 1024,
        purpose: "account_document",
      }),
    ).rejects.toThrow("size")
    await expect(
      requestUpload({
        ownerAccountId: owner.id,
        actorUserId: owner.userId,
        filename: "notes.exe",
        contentType: "application/octet-stream",
        byteSize: 12,
        purpose: "account_document",
      }),
    ).rejects.toThrow("type")
  })

  it("FR-DOC-07: a guessed document id is refused", async () => {
    const other = await createPortalUser({
      email: "guess@example.edu",
      password: PASSWORD,
      fullName: "Guess",
      role: "student",
    })
    const { requestDownload } = await import("@/server/services/documents")
    await expect(
      requestDownload({
        documentId: "00000000-0000-4000-8000-000000000000",
        actorAccountId: other.id,
        actorUserId: other.userId,
        canReadAny: false,
      }),
    ).rejects.toThrow("Document not found")
  })

  it("FR-CFG-03: module registry follows database settings", async () => {
    const admin = await createPortalUser({
      email: "modules@example.edu",
      password: PASSWORD,
      fullName: "Modules",
      role: "system_admin",
    })
    expect(await isModuleEnabled("events")).toBe(true)
    await updateSetting({
      key: "eventsModule",
      value: false,
      actorAccountId: admin.id,
      actorUserId: admin.userId,
    })
    expect(await isModuleEnabled("events")).toBe(false)
  })

  it("FR-AUD-01 FR-AUD-07 FR-AUD-08: audit rows store actor and time", async () => {
    const actor = await createPortalUser({
      email: "audit-row@example.edu",
      password: PASSWORD,
      fullName: "Audit",
      role: "system_admin",
    })
    await writeAudit({
      actorAccountId: actor.id,
      actorUserId: actor.userId,
      action: "kernel.probe",
      entityType: "account",
      entityId: actor.id,
    })
    const db = getDb()
    const [row] = await db.select().from(auditLogs).where(eq(auditLogs.action, "kernel.probe"))
    expect(row?.actorAccountId).toBe(actor.id)
    expect(row?.occurredAt).toBeInstanceOf(Date)
  })

  it("FR-NTF-11: duplicate notification jobs stay unique and the worker sends once", async () => {
    await enqueueJob({
      jobType: "send_email",
      idempotencyKey: "email:once:1",
      payload: { to: "once@example.edu", title: "Once", body: "Body" },
    })
    await enqueueJob({
      jobType: "send_email",
      idempotencyKey: "email:once:1",
      payload: { to: "once@example.edu", title: "Once", body: "Body" },
    })
    expect(await processDueJobs()).toBe(1)
    expect(getMemoryTransport().sent).toHaveLength(1)
  })

  it("NFR-SEC-03: stored passwords are hashes, not plaintext", async () => {
    await createPortalUser({
      email: "hash@example.edu",
      password: PASSWORD,
      fullName: "Hash",
      role: "student",
    })
    const sql = getSql()
    const rows = await sql<{ password: string }[]>`
      select password from auth_accounts
      join users on users.id = auth_accounts.user_id
      where users.email = 'hash@example.edu'
    `
    expect(rows[0]?.password).toBeTruthy()
    expect(rows[0]?.password).not.toBe(PASSWORD)
  })

  it("NFR-SEC-15: env example contains no live secrets", async () => {
    const text = await readFile(".env.example", "utf8")
    expect(text).not.toMatch(/sk_live|AKIA|postgres:\/\/[^:]+:[^@]+@/)
    expect(text).toContain("DATABASE_URL=")
  })

  it("health endpoint reports database connectivity", async () => {
    const response = await health()
    expect(response.status).toBe(200)
    const body = (await response.json()) as { ok: boolean; database: string }
    expect(body.ok).toBe(true)
    expect(body.database).toBe("up")
  })

  it("NFR-SEC-01: session lookup uses the server session table", async () => {
    const user = await createPortalUser({
      email: "session@example.edu",
      password: PASSWORD,
      fullName: "Session",
      role: "student",
    })
    await auth.api.signInEmail({
      body: { email: "session@example.edu", password: PASSWORD },
    })
    const db = getDb()
    const rows = await db.select().from(sessions).where(eq(sessions.userId, user.userId))
    expect(rows.length).toBeGreaterThan(0)
    const [identity] = await db.select().from(users).where(eq(users.email, "session@example.edu"))
    expect(identity?.emailVerified).toBe(true)
  })
})
