import { and, eq, lt } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import {
  accounts,
  alumniProfiles,
  authAccounts,
  sessions,
  studentProfiles,
  users,
  verifications,
} from "@/server/db/schema"
import { writeAudit } from "@/server/services/audit"
import { getSetting } from "@/server/services/settings"

export const disposeExpiredRecords = async () => {
  const days = Number(await getSetting("retentionDays"))
  if (!Number.isFinite(days) || days < 30) return { retired: 0 }
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
  const db = getDb()
  const due = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.status, "deactivated"), lt(accounts.updatedAt, cutoff)))
  let retired = 0
  for (const account of due) {
    const tombstone = `retired-${account.id}@invalid.local`
    await db.delete(sessions).where(eq(sessions.userId, account.userId))
    await db.delete(authAccounts).where(eq(authAccounts.userId, account.userId))
    await db.delete(verifications).where(eq(verifications.identifier, account.email))
    await db
      .update(accounts)
      .set({
        status: "retired",
        fullName: "Retired account",
        email: tombstone,
        phone: null,
        matricNumber: null,
        preferences: {},
        updatedAt: new Date(),
      })
      .where(eq(accounts.id, account.id))
    await db
      .update(users)
      .set({
        name: "Retired account",
        email: tombstone,
        emailVerified: false,
        updatedAt: new Date(),
      })
      .where(eq(users.id, account.userId))
    await db
      .update(studentProfiles)
      .set({
        phone: null,
        address: null,
        matricNumber: null,
        cgpa: null,
        skills: [],
        interests: [],
        careerObjectives: null,
        updatedAt: new Date(),
      })
      .where(eq(studentProfiles.accountId, account.id))
    await db
      .update(alumniProfiles)
      .set({
        phone: null,
        address: null,
        matricNumber: null,
        cgpa: null,
        skills: [],
        interests: [],
        careerObjectives: null,
        biography: null,
        links: [],
        updatedAt: new Date(),
      })
      .where(eq(alumniProfiles.accountId, account.id))
    const { cancelPendingJobsForAccount } = await import("@/server/services/counselling")
    await cancelPendingJobsForAccount(account.id)
    await writeAudit({
      missingActor: "system",
      action: "account.retired",
      entityType: "account",
      entityId: account.id,
      newValue: { retentionDays: days },
    })
    retired += 1
  }
  return { retired }
}
