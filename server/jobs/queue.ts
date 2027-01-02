import { and, eq, lte, sql } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import { notificationJobs } from "@/server/db/schema"

export type JobPayload = Record<string, unknown>

export const enqueueJob = async (input: {
  jobType: string
  payload: JobPayload
  idempotencyKey: string
}): Promise<{ inserted: boolean; id?: string }> => {
  const db = getDb()
  const inserted = await db
    .insert(notificationJobs)
    .values({
      jobType: input.jobType,
      payload: input.payload,
      idempotencyKey: input.idempotencyKey,
      status: "pending",
    })
    .onConflictDoNothing()
    .returning({ id: notificationJobs.id })
  return { inserted: inserted.length > 0, id: inserted[0]?.id }
}

export const claimDueJobs = async (limit = 10) => {
  const db = getDb()
  const due = await db
    .select()
    .from(notificationJobs)
    .where(
      and(eq(notificationJobs.status, "pending"), lte(notificationJobs.nextRunAt, sql`now()`)),
    )
    .limit(limit)

  const claimed = []
  for (const job of due) {
    const updated = await db
      .update(notificationJobs)
      .set({
        status: "processing",
        attemptCount: sql`${notificationJobs.attemptCount} + 1`,
        updatedAt: new Date(),
      })
      .where(and(eq(notificationJobs.id, job.id), eq(notificationJobs.status, "pending")))
      .returning()
    if (updated[0]) {
      claimed.push(updated[0])
    }
  }
  return claimed
}

const scrubbedPayload = sql`case when ${notificationJobs.payload} ->> 'sensitive' = 'true'
  then jsonb_build_object('to', ${notificationJobs.payload} -> 'to', 'title', ${notificationJobs.payload} -> 'title', 'scrubbed', true)
  else ${notificationJobs.payload} end`

export const completeJob = async (id: string, note?: string | null) => {
  const db = getDb()
  await db
    .update(notificationJobs)
    .set({
      status: "completed",
      payload: scrubbedPayload,
      lastError: note ? note.slice(0, 500) : null,
      updatedAt: new Date(),
    })
    .where(eq(notificationJobs.id, id))
}

export const failJob = async (id: string, error: string, attemptCount: number) => {
  const db = getDb()
  const delayMinutes = Math.min(60, 2 ** Math.max(0, attemptCount - 1))
  const next = new Date(Date.now() + delayMinutes * 60_000)
  const status = attemptCount >= 8 ? "failed" : "pending"
  await db
    .update(notificationJobs)
    .set({
      status,
      ...(status === "failed" ? { payload: scrubbedPayload } : {}),
      lastError: error.slice(0, 500),
      nextRunAt: next,
      updatedAt: new Date(),
    })
    .where(eq(notificationJobs.id, id))
}
