import { desc, eq, sql } from "drizzle-orm"
import { getDb, getSql } from "@/server/db/client"
import { databaseBackups, notificationJobs } from "@/server/db/schema"
import type { PortalAccount } from "@/server/services/accounts"
import { isCentreAdmin } from "@/server/auth/roles"

export const getMonitoringSnapshot = async (actor: PortalAccount) => {
  if (!isCentreAdmin(actor.role)) throw new Error("Monitoring not found")
  const sqlClient = getSql()
  let database: "up" | "down" = "down"
  try {
    await sqlClient`select 1 as ok`
    database = "up"
  } catch {
    database = "down"
  }
  const db = getDb()
  const counts = await db
    .select({
      status: notificationJobs.status,
      count: sql<number>`count(*)::int`,
    })
    .from(notificationJobs)
    .where(eq(notificationJobs.jobType, "send_email"))
    .groupBy(notificationJobs.status)
  const [latestJob] = await db
    .select({ updatedAt: notificationJobs.updatedAt, status: notificationJobs.status })
    .from(notificationJobs)
    .orderBy(desc(notificationJobs.updatedAt))
    .limit(1)
  const [latestBackup] = await db
    .select()
    .from(databaseBackups)
    .orderBy(desc(databaseBackups.startedAt))
    .limit(1)
  const byStatus = Object.fromEntries(counts.map((row) => [row.status, Number(row.count)]))
  return {
    database,
    emailJobs: {
      pending: byStatus.pending ?? 0,
      processing: byStatus.processing ?? 0,
      completed: byStatus.completed ?? 0,
      failed: byStatus.failed ?? 0,
    },
    lastJobAt: latestJob?.updatedAt ?? null,
    lastJobStatus: latestJob?.status ?? null,
    lastBackup: latestBackup
      ? {
          id: latestBackup.id,
          status: latestBackup.status,
          startedAt: latestBackup.startedAt,
          finishedAt: latestBackup.finishedAt,
          byteSize: latestBackup.byteSize,
        }
      : null,
    checkedAt: new Date(),
  }
}
