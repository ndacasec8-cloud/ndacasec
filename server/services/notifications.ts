import { and, desc, eq } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import { notifications } from "@/server/db/schema"
import { enqueueJob } from "@/server/jobs/queue"

export const notifyRecipient = async (input: {
  recipientAccountId: string
  recipientEmail: string
  eventType: string
  entityId: string
  eventVersion?: string
  title: string
  body: string
  href?: string
  sendEmail: boolean
}): Promise<void> => {
  const version = input.eventVersion ?? "1"
  const idempotencyKey = `${input.eventType}:${input.entityId}:${input.recipientAccountId}:${version}`
  const db = getDb()
  await db
    .insert(notifications)
    .values({
      recipientAccountId: input.recipientAccountId,
      eventType: input.eventType,
      title: input.title,
      body: input.body,
      href: input.href ?? null,
      idempotencyKey,
    })
    .onConflictDoNothing()

  if (input.sendEmail) {
    await enqueueJob({
      jobType: "send_email",
      idempotencyKey: `email:${idempotencyKey}`,
      payload: {
        to: input.recipientEmail,
        title: input.title,
        body: input.body,
        href: input.href ?? null,
      },
    })
  }
}

export const listNotifications = async (accountId: string) => {
  const db = getDb()
  return db
    .select()
    .from(notifications)
    .where(eq(notifications.recipientAccountId, accountId))
    .orderBy(desc(notifications.createdAt))
    .limit(50)
}

export const markNotificationRead = async (accountId: string, notificationId: string) => {
  const db = getDb()
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.id, notificationId),
        eq(notifications.recipientAccountId, accountId),
      ),
    )
}
