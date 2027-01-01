import { eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"
import { auth } from "@/server/auth/auth"
import { recordLoginFailure, assertNotLocked } from "@/server/auth/lockout"
import { DEFAULT_ROLE_PERMISSIONS } from "@/server/auth/permissions"
import { getMemoryTransport } from "@/server/email/memory"
import { getObjectStore } from "@/server/files"
import { processDueJobs } from "@/server/jobs/worker"
import { enqueueJob } from "@/server/jobs/queue"
import { createPortalUser, listPermissionsForRole } from "@/server/services/accounts"
import {
  completeUpload,
  requestDownload,
  requestUpload,
  storeUploadContent,
} from "@/server/services/documents"
import { notifyRecipient } from "@/server/services/notifications"
import { getAllSettings, updateSetting } from "@/server/services/settings"
import { getDb, getSql } from "@/server/db/client"
import { auditLogs } from "@/server/db/schema"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"

describe("kernel integration", () => {
  beforeEach(async () => {
    await resetKernelTables()
    getMemoryTransport().sent.length = 0
  })

  it("seeds every Document 01 section 7 setting", async () => {
    const settings = await getAllSettings()
    expect(settings.studentVerificationRequired).toBe(false)
    expect(settings.opportunityApprovalMode).toBe("school_review")
    expect(settings.sessionIdleMinutes).toBe(30)
  })

  it("audits setting changes and refuses unknown keys", async () => {
    const admin = await createPortalUser({
      email: "sysadmin@example.edu",
      password: PASSWORD,
      fullName: "System Admin",
      role: "system_admin",
    })
    await updateSetting({
      key: "studentVerificationRequired",
      value: true,
      actorAccountId: admin.id,
      actorUserId: admin.userId,
    })
    const settings = await getAllSettings()
    expect(settings.studentVerificationRequired).toBe(true)
    const db = getDb()
    const rows = await db.select().from(auditLogs).where(eq(auditLogs.action, "settings.update"))
    expect(rows.length).toBeGreaterThan(0)
    expect(rows[0]?.actorAccountId).toBe(admin.id)
    await expect(
      updateSetting({
        key: "notARealSetting",
        value: true,
        actorAccountId: admin.id,
        actorUserId: admin.userId,
      }),
    ).rejects.toThrow("Unknown setting")
  })

  it("keeps audit rows append-only", async () => {
    const admin = await createPortalUser({
      email: "audit@example.edu",
      password: PASSWORD,
      fullName: "Auditor",
      role: "system_admin",
    })
    const sql = getSql()
    await expect(
      sql`update audit_logs set action = 'tamper' where actor_account_id = ${admin.id}`,
    ).rejects.toThrow()
    await expect(
      sql`delete from audit_logs where actor_account_id = ${admin.id}`,
    ).rejects.toThrow()
  })

  it("loads the six-role permission matrix from the database", async () => {
    const student = await listPermissionsForRole("student")
    expect(student).toEqual(DEFAULT_ROLE_PERMISSIONS.student)
    expect(student).not.toContain("admin.access")
  })

  it("locks an email after repeated failures", async () => {
    for (let index = 0; index < 5; index += 1) {
      await recordLoginFailure("locked@example.edu")
    }
    await expect(assertNotLocked("locked@example.edu")).rejects.toThrow("temporarily locked")
  })

  it("signs in an active verified user and rejects a bad password", async () => {
    await createPortalUser({
      email: "student@example.edu",
      password: PASSWORD,
      fullName: "Student User",
      role: "student",
    })
    const ok = await auth.api.signInEmail({
      body: { email: "student@example.edu", password: PASSWORD },
    })
    expect(ok.user.email).toBe("student@example.edu")
    await expect(
      auth.api.signInEmail({
        body: { email: "student@example.edu", password: "Wrong#Password9" },
      }),
    ).rejects.toThrow()
  })

  it("refuses a private file to a different account", async () => {
    const owner = await createPortalUser({
      email: "owner@example.edu",
      password: PASSWORD,
      fullName: "Owner",
      role: "student",
    })
    const other = await createPortalUser({
      email: "other@example.edu",
      password: PASSWORD,
      fullName: "Other",
      role: "student",
    })
    const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34])
    const grant = await requestUpload({
      ownerAccountId: owner.id,
      actorUserId: owner.userId,
      filename: "cv.pdf",
      contentType: "application/pdf",
      byteSize: pdf.byteLength,
      purpose: "account_document",
    })
    const documentKey = `account_document/${owner.id}/${grant.documentId}/cv.pdf`
    await getObjectStore().put(documentKey, pdf, "application/pdf")
    await completeUpload({
      documentId: grant.documentId,
      actorAccountId: owner.id,
      actorUserId: owner.userId,
      canReadAny: false,
    })
    await expect(
      requestDownload({
        documentId: grant.documentId,
        actorAccountId: other.id,
        actorUserId: other.userId,
        canReadAny: false,
      }),
    ).rejects.toThrow("Document not found")
    const allowed = await requestDownload({
      documentId: grant.documentId,
      actorAccountId: owner.id,
      actorUserId: owner.userId,
      canReadAny: false,
    })
    expect(allowed.download.url).toBe(`/api/files/${grant.documentId}/content`)
  })

  it("stores and returns a document through the same-origin content path", async () => {
    const owner = await createPortalUser({
      email: "same-origin-files@example.edu",
      password: PASSWORD,
      fullName: "Files",
      role: "student",
    })
    const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34])
    const grant = await requestUpload({
      ownerAccountId: owner.id,
      actorUserId: owner.userId,
      filename: "cv.pdf",
      contentType: "application/pdf",
      byteSize: pdf.byteLength,
      purpose: "cv",
    })
    expect(grant.upload.url).toBe(`/api/files/${grant.documentId}/content`)
    expect(grant.upload.url).not.toContain("r2.cloudflarestorage.com")
    await storeUploadContent({
      documentId: grant.documentId,
      actorAccountId: owner.id,
      bytes: pdf,
    })
    await completeUpload({
      documentId: grant.documentId,
      actorAccountId: owner.id,
      actorUserId: owner.userId,
      canReadAny: false,
    })
    const downloaded = await requestDownload({
      documentId: grant.documentId,
      actorAccountId: owner.id,
      actorUserId: owner.userId,
      canReadAny: false,
    })
    expect(Buffer.from(downloaded.bytes).subarray(0, 4).toString()).toBe("%PDF")
  })

  it("rejects a file whose signature does not match the declared type", async () => {
    const owner = await createPortalUser({
      email: "files@example.edu",
      password: PASSWORD,
      fullName: "Files",
      role: "student",
    })
    const html = new TextEncoder().encode("<html>nope</html>")
    const grant = await requestUpload({
      ownerAccountId: owner.id,
      actorUserId: owner.userId,
      filename: "cv.pdf",
      contentType: "application/pdf",
      byteSize: html.byteLength,
      purpose: "account_document",
    })
    await getObjectStore().put(
      `account_document/${owner.id}/${grant.documentId}/cv.pdf`,
      html,
      "application/pdf",
    )
    await expect(
      completeUpload({
        documentId: grant.documentId,
        actorAccountId: owner.id,
        actorUserId: owner.userId,
        canReadAny: false,
      }),
    ).rejects.toThrow("signature")
  })

  it("enqueues one notification per event and sends email from the worker", async () => {
    const recipient = await createPortalUser({
      email: "notice@example.edu",
      password: PASSWORD,
      fullName: "Notice",
      role: "student",
    })
    await notifyRecipient({
      recipientAccountId: recipient.id,
      recipientEmail: recipient.email,
      eventType: "kernel.test",
      entityId: recipient.id,
      title: "Kernel notice",
      body: "A test notice without secrets.",
      sendEmail: true,
    })
    await notifyRecipient({
      recipientAccountId: recipient.id,
      recipientEmail: recipient.email,
      eventType: "kernel.test",
      entityId: recipient.id,
      title: "Kernel notice",
      body: "A test notice without secrets.",
      sendEmail: true,
    })
    const processed = await processDueJobs()
    expect(processed).toBe(1)
    expect(getMemoryTransport().sent).toHaveLength(1)
    expect(getMemoryTransport().sent[0]?.to).toBe("notice@example.edu")
  })

  it("ignores a duplicate job idempotency key", async () => {
    const first = await enqueueJob({
      jobType: "send_email",
      idempotencyKey: "email:dup:1",
      payload: { to: "a@example.edu", title: "One", body: "Body" },
    })
    const second = await enqueueJob({
      jobType: "send_email",
      idempotencyKey: "email:dup:1",
      payload: { to: "a@example.edu", title: "One", body: "Body" },
    })
    expect(first.inserted).toBe(true)
    expect(second.inserted).toBe(false)
  })
})
