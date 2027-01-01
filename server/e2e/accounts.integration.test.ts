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
})
