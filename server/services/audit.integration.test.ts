import { desc, eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"
import { GET as getAudit } from "@/app/api/admin/audit/route"
import { schoolConfig } from "@/school/school.config"
import { describeChanges } from "@/server/audit/changes"
import { auth } from "@/server/auth/auth"
import { getDb } from "@/server/db/client"
import { auditLogs, verifications } from "@/server/db/schema"
import { createPortalUser } from "@/server/services/accounts"
import { listAuditEntries, writeAudit } from "@/server/services/audit"
import { signInHeaders } from "@/test/auth-headers"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"
const roleLabels = schoolConfig.roleLabels

const list = (input: Partial<Parameters<typeof listAuditEntries>[0]> = {}) =>
  listAuditEntries({ permissions: ["users.manage"], roleLabels, ...input })

const latest = async (action: string) => {
  const [row] = await getDb()
    .select()
    .from(auditLogs)
    .where(eq(auditLogs.action, action))
    .orderBy(desc(auditLogs.occurredAt))
    .limit(1)
  return row
}

const newStudent = (email: string) =>
  createPortalUser({ email, password: PASSWORD, fullName: "Ada Obi", role: "student" })

describe("audit trail", () => {
  beforeEach(async () => {
    await resetKernelTables()
  })

  it("FR-AUD-08: sign-out, password change and password reset record the person", async () => {
    const student = await newStudent("actor@example.edu")
    const headers = await signInHeaders(student.email, PASSWORD)

    await expect(
      auth.api.changePassword({ body: { currentPassword: "Wrong#Portal9", newPassword: "Fresh#Portal9" }, headers }),
    ).rejects.toThrow()
    expect(await latest("auth.password_change")).toBeUndefined()

    await auth.api.changePassword({ body: { currentPassword: PASSWORD, newPassword: "Fresh#Portal9" }, headers })
    expect((await latest("auth.password_change"))?.actorAccountId).toBe(student.id)

    await auth.api.signOut({ headers })
    expect((await latest("auth.sign_out"))?.actorAccountId).toBe(student.id)

    await getDb().insert(verifications).values({
      identifier: "reset-password:known-token",
      value: student.userId,
      expiresAt: new Date(Date.now() + 60_000),
    })
    await auth.api.resetPassword({ body: { token: "known-token", newPassword: "Newer#Portal9" } })
    expect((await latest("auth.password_reset"))?.actorAccountId).toBe(student.id)
  })

  it("FR-AUD-08: a failed sign-in names the account only when the email matches one", async () => {
    const student = await newStudent("known@example.edu")
    for (const email of [student.email, "nobody@example.edu"]) {
      await auth.api.signInEmail({ body: { email, password: "Wrong#Portal9" } }).catch(() => undefined)
    }
    const { rows } = await list({ group: "access" })
    const actors = rows.filter((row) => row.action === "auth.sign_in_failed").map((row) => row.actor)
    expect(actors).toHaveLength(2)
    expect(actors).toContainEqual(expect.objectContaining({ kind: "person", id: student.id }))
    expect(actors).toContainEqual({ kind: "no_account" })
  })

  it("separates system actions from older rows with no recorded person", async () => {
    await writeAudit({ missingActor: "system", action: "opportunity.expired", entityType: "opportunity" })
    await getDb().insert(auditLogs).values({ action: "auth.sign_out", entityType: "session" })
    const { rows } = await list()
    expect(rows.find((row) => row.action === "opportunity.expired")?.actor).toEqual({ kind: "system" })
    expect(rows.find((row) => row.action === "auth.sign_out")?.actor).toEqual({ kind: "not_recorded" })
  })

  it("filters by person, action type and date, and names the record", async () => {
    const student = await newStudent("filter@example.edu")
    await writeAudit({ actorAccountId: student.id, action: "profile.updated", entityType: "profile", entityId: student.id })
    await getDb().insert(auditLogs).values({
      action: "settings.update",
      entityType: "setting",
      entityId: "eventsModule",
      occurredAt: new Date("2026-03-01T23:30:00Z"),
    })
    const byPerson = await list({ person: "ada", group: "profiles" })
    expect(byPerson.total).toBe(1)
    expect(byPerson.rows[0]).toMatchObject({
      actionLabel: "Updated their profile",
      record: { name: "Ada Obi", href: `/admin/users/${student.id}` },
    })
    expect((await list({ from: "2026-03-02", to: "2026-03-02" })).total).toBe(1)
    expect((await list({ from: "2026-03-01", to: "2026-03-01" })).total).toBe(0)
    expect((await list({ permissions: [], group: "profiles" })).rows[0]?.record?.href).toBeNull()
  })

  it("never shows passwords, tokens, codes or private notes", async () => {
    const show = (action: string, newValue: unknown) =>
      JSON.stringify(describeChanges({ action, previousValue: null, newValue }, roleLabels))
    for (const key of ["password", "resetToken", "otp", "verification_code", "tokenHash", "note", "centreNote"]) {
      expect(show("account.updated", { nested: { [key]: "s3cret-value" } }), key).not.toContain("s3cret-value")
    }
    expect(show("case_note.created", { body: "Feels anxious" })).not.toContain("anxious")
    expect(show("employer.rejected", { reason: "See /set-password?token=abc123" })).not.toContain("abc123")
    expect(show("employer.rejected", { reason: "The CAC number is wrong" })).toContain("The CAC number is wrong")
  })

  it("applies the same hiding to the audit API", async () => {
    const admin = await createPortalUser({
      email: "audit-api@example.edu",
      password: PASSWORD,
      fullName: "Admin",
      role: "casec_admin",
    })
    await writeAudit({
      actorAccountId: admin.id,
      action: "application.centre_note",
      entityType: "application",
      newValue: { note: "Private remark" },
    })
    const headers = await signInHeaders(admin.email, PASSWORD)
    const response = await getAudit(new Request("http://localhost:3000/api/admin/audit", { headers }))
    expect(response.status).toBe(200)
    expect(await response.text()).not.toContain("Private remark")
  })
})
