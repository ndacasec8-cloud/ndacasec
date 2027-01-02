import { and, desc, eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"
import { PATCH as patchStatus } from "@/app/api/admin/users/[id]/status/route"
import { getDb } from "@/server/db/client"
import { accounts, auditLogs, staffInvitations } from "@/server/db/schema"
import type { AccountStatus, Role } from "@/server/auth/roles"
import { assignAccountRole, setAccountStatus } from "@/server/services/account-admin"
import { createPortalUser, getAccountById } from "@/server/services/accounts"
import { acceptInvitation, cancelInvitation, inviteStaff, listWaitingInvitations } from "@/server/services/invitations"
import { signInHeaders } from "@/test/auth-headers"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"
const REASON = "Left the university"

const person = (name: string, role: Role, status: AccountStatus = "active") =>
  createPortalUser({ email: `${name}@example.edu`, password: PASSWORD, fullName: name, role, status })

const statusOf = async (id: string) => (await getAccountById(id))?.status

const lastAudit = async (action: string) => {
  const [row] = await getDb()
    .select()
    .from(auditLogs)
    .where(eq(auditLogs.action, action))
    .orderBy(desc(auditLogs.occurredAt))
    .limit(1)
  return row
}

describe("account administration", () => {
  beforeEach(async () => {
    await resetKernelTables()
  })

  it("FR-ACC-09: needs a reason and records it with the change", async () => {
    const admin = await person("centre", "casec_admin")
    const student = await person("student", "student")
    await expect(
      setAccountStatus({ accountId: student.id, status: "suspended", reason: "  ", actor: admin }),
    ).rejects.toThrow("reason is required")
    expect(await statusOf(student.id)).toBe("active")
    await setAccountStatus({ accountId: student.id, status: "suspended", reason: REASON, actor: admin })
    expect(await lastAudit("account.suspended")).toMatchObject({
      actorAccountId: admin.id,
      entityId: student.id,
      newValue: { status: "suspended", reason: REASON },
    })
  })

  it("nobody changes their own status or role", async () => {
    await person("other-system", "system_admin")
    for (const admin of [await person("centre", "casec_admin"), await person("system", "system_admin")]) {
      await expect(
        setAccountStatus({ accountId: admin.id, status: "deactivated", reason: REASON, actor: admin }),
      ).rejects.toThrow("your own")
      await expect(
        assignAccountRole({ accountId: admin.id, role: "counsellor", reason: REASON, actor: admin }),
      ).rejects.toThrow("your own")
    }
  })

  it("a centre admin cannot manage, promote to or invite a system administrator", async () => {
    const admin = await person("centre", "casec_admin")
    const system = await person("system", "system_admin")
    await person("spare", "system_admin")
    const counsellor = await person("counsellor", "counsellor")
    await expect(
      setAccountStatus({ accountId: system.id, status: "suspended", reason: REASON, actor: admin }),
    ).rejects.toThrow("Only a system administrator")
    await expect(
      assignAccountRole({ accountId: counsellor.id, role: "system_admin", reason: REASON, actor: admin }),
    ).rejects.toThrow("cannot be given")
    await expect(
      inviteStaff({ email: "new@example.edu", role: "system_admin", actor: admin }),
    ).rejects.toThrow("Only a system administrator")

    const headers = await signInHeaders(admin.email, PASSWORD)
    const response = await patchStatus(
      new Request(`http://localhost:3000/api/admin/users/${system.id}/status`, {
        method: "PATCH",
        headers: { ...Object.fromEntries(headers), origin: "http://localhost:3000", "content-type": "application/json" },
        body: JSON.stringify({ status: "suspended", reason: REASON }),
      }),
      { params: Promise.resolve({ id: system.id }) },
    )
    expect(response.status).toBe(400)
    expect(await statusOf(system.id)).toBe("active")
  })

  it("always keeps one active system administrator, even when two act at once", async () => {
    const first = await person("first", "system_admin")
    await expect(
      setAccountStatus({ accountId: first.id, status: "suspended", reason: REASON, actor: first }),
    ).rejects.toThrow("last active system administrator")
    await expect(
      assignAccountRole({ accountId: first.id, role: "counsellor", reason: REASON, actor: first }),
    ).rejects.toThrow("last active system administrator")

    const second = await person("second", "system_admin")
    const results = await Promise.allSettled([
      setAccountStatus({ accountId: second.id, status: "suspended", reason: REASON, actor: first }),
      assignAccountRole({ accountId: first.id, role: "counsellor", reason: REASON, actor: second }),
    ])
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1)
    const left = await getDb()
      .select()
      .from(accounts)
      .where(and(eq(accounts.role, "system_admin"), eq(accounts.status, "active")))
    expect(left).toHaveLength(1)
  })

  it("restoring an account never skips email confirmation or verification", async () => {
    const admin = await person("centre", "casec_admin")
    const waiting = await person("waiting", "student", "pending_verification")
    const change = (status: AccountStatus) =>
      setAccountStatus({ accountId: waiting.id, status, reason: REASON, actor: admin })
    await expect(change("active")).rejects.toThrow("cannot be changed that way")
    await change("suspended")
    await change("deactivated")
    await change("active")
    expect(await statusOf(waiting.id)).toBe("pending_verification")
  })

  it("replaces and cancels waiting invitations", async () => {
    const admin = await person("centre", "casec_admin")
    const invite = () => inviteStaff({ email: "New.Guide@example.edu", role: "counsellor", actor: admin })
    const accept = (token: string) =>
      acceptInvitation({ token, fullName: "Guide", password: PASSWORD, privacyAccepted: true })
    await expect(
      inviteStaff({ email: "not-an-email", role: "counsellor", actor: admin }),
    ).rejects.toThrow("valid email")
    const first = await invite()
    const second = await invite()
    expect((await listWaitingInvitations()).map((row) => row.id)).toEqual([second.invitationId])
    await expect(accept(first.token)).rejects.toThrow("expired")
    await cancelInvitation(second.invitationId, admin)
    await expect(accept(second.token)).rejects.toThrow("expired")
    expect(await listWaitingInvitations()).toEqual([])
    expect(await getDb().select().from(staffInvitations)).toHaveLength(2)
    expect((await lastAudit("staff.invitation_cancelled"))?.entityId).toBe(second.invitationId)
  })
})
