import { eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"
import { createPortalUser } from "@/server/services/accounts"
import { cleanupE2eAccounts, createE2eAccounts } from "@/server/e2e/accounts"
import { getDb } from "@/server/db/client"
import {
  accounts,
  cvs,
  documents,
  organisations,
  profileDocuments,
  siwesPlacements,
  studentProfiles,
} from "@/server/db/schema"
import { getObjectStore } from "@/server/files"
import { writeAudit } from "@/server/services/audit"
import { searchAccounts } from "@/server/services/account-admin"
import { getAdminDashboard } from "@/server/services/dashboard"
import { buildReport } from "@/server/services/reports"
import { auditLogs, authAccounts, sessions, users } from "@/server/db/schema"
import { registerEmployer, registerStudent } from "@/server/services/registration"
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

  it("finds accounts that E2E runs create through public signup", async () => {
    const base = { password: "Campus#Portal9", privacyAccepted: true }
    await registerStudent({ ...base, fullName: "E2E Signup", email: "delivered+e2e-student-reg-1@resend.dev" })
    await registerEmployer({
      ...base,
      organisationName: "E2E Signup Organisation",
      email: "delivered+e2e-employer-reg-1@resend.dev",
      phone: "08031234567",
    })
    await registerStudent({ ...base, fullName: "Ordinary Student", email: "ordinary@example.edu" })
    expect(await cleanupE2eAccounts()).toEqual({ accounts: 2, organisations: 1 })
    const active = (await getDb().select().from(accounts)).filter((row) => row.status !== "retired")
    expect(active.map((row) => row.email)).toEqual(["ordinary@example.edu"])
  })

  it("removes dependent E2E rows and stored files without touching ordinary documents", async () => {
    const ordinary = await createPortalUser({
      email: "ordinary-files@example.edu",
      password: "Campus#Portal9",
      fullName: "Ordinary Student",
      role: "student",
    })
    const created = await createE2eAccounts("filecleanup")
    const db = getDb()
    const [student] = await db
      .select()
      .from(accounts)
      .where(eq(accounts.email, created.find((row) => row.role === "student")!.email))
    const [employer] = await db
      .select()
      .from(accounts)
      .where(eq(accounts.email, created.find((row) => row.role === "employer")!.email))
    const store = getObjectStore()
    const pdf = new TextEncoder().encode("%PDF-1.4 e2e")
    const [cv] = await db
      .insert(documents)
      .values({
        ownerAccountId: student.id,
        purpose: "cv",
        objectKey: `cv/${student.id}/e2e.pdf`,
        originalFilename: "e2e.pdf",
        contentType: "application/pdf",
        byteSize: pdf.byteLength,
        status: "ready",
      })
      .returning()
    const [ordinaryDoc] = await db
      .insert(documents)
      .values({
        ownerAccountId: ordinary.id,
        purpose: "cv",
        objectKey: `cv/${ordinary.id}/ordinary.pdf`,
        originalFilename: "ordinary.pdf",
        contentType: "application/pdf",
        byteSize: pdf.byteLength,
        status: "ready",
      })
      .returning()
    await store.put(cv.objectKey, pdf, "application/pdf")
    await store.put(ordinaryDoc.objectKey, pdf, "application/pdf")
    await db.insert(studentProfiles).values({
      accountId: student.id,
      cvDocumentId: cv.id,
      skills: [],
      interests: [],
    })
    await db.insert(profileDocuments).values({
      accountId: student.id,
      documentId: cv.id,
      kind: "cv",
    })
    await db.insert(cvs).values({
      accountId: student.id,
      title: "E2E CV",
      template: "classic",
      pdfDocumentId: cv.id,
    })
    await db.insert(siwesPlacements).values({
      studentAccountId: student.id,
      organisationName: "E2E Host",
      status: "requested",
      requestDocumentId: cv.id,
      evaluatorAccountId: employer.id,
    })

    const result = await cleanupE2eAccounts()
    expect(result.accounts).toBe(6)
    expect(await store.get(cv.objectKey)).toBeNull()
    expect(await store.get(ordinaryDoc.objectKey)).not.toBeNull()
    const remainingDocs = await db.select().from(documents)
    expect(remainingDocs.map((row) => row.id)).toEqual([ordinaryDoc.id])
    const remainingAccounts = await db.select().from(accounts)
    expect(remainingAccounts.map((row) => row.email)).toEqual(["ordinary-files@example.edu"])
    const leftoverOrgs = await db.select().from(organisations)
    expect(leftoverOrgs).toEqual([])
  })

  it("retires audit-referenced E2E accounts without changing audit rows", async () => {
    const ordinary = await createPortalUser({
      email: "ordinary-admin@example.edu",
      password: "Campus#Portal9",
      fullName: "Ordinary Admin",
      role: "casec_admin",
    })
    const created = await createE2eAccounts("retireaudit")
    const db = getDb()
    const [student] = await db
      .select()
      .from(accounts)
      .where(eq(accounts.email, created.find((row) => row.role === "student")!.email))
    await writeAudit({
      actorAccountId: student.id,
      actorUserId: student.userId,
      action: "e2e.audit",
      entityType: "account",
      entityId: student.id,
    })
    const before = await db.select().from(auditLogs)

    await cleanupE2eAccounts()

    const after = await db.select().from(auditLogs)
    expect(after).toEqual(before)
    const [retired] = await db.select().from(accounts).where(eq(accounts.id, student.id))
    expect(retired?.status).toBe("retired")
    expect(retired?.email).toBe(`retired-${student.id}@invalid.local`)
    expect(retired?.fullName).toBe("Retired account")
    const [retiredUser] = await db.select().from(users).where(eq(users.id, student.userId))
    expect(retiredUser?.email).toBe(`retired-${student.id}@invalid.local`)
    expect(await db.select().from(sessions).where(eq(sessions.userId, student.userId))).toEqual([])
    expect(await db.select().from(authAccounts).where(eq(authAccounts.userId, student.userId))).toEqual([])

    const listed = await searchAccounts({ query: "Retired" })
    expect(listed.rows).toEqual([])
    const dashboard = await getAdminDashboard(ordinary)
    expect(dashboard.students).toBe(0)
    const report = await buildReport(ordinary, "users")
    expect(report.rows).toEqual([])
    const [kept] = await db.select().from(accounts).where(eq(accounts.id, ordinary.id))
    expect(kept?.email).toBe("ordinary-admin@example.edu")
  })
})
