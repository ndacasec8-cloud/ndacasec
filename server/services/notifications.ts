import { and, desc, eq } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import { accounts, notificationPreferences, notifications } from "@/server/db/schema"
import { enqueueJob } from "@/server/jobs/queue"

export const NOTIFICATION_CATALOGUE = {
  "registration.received": { category: "registration", essential: true, email: false },
  "verification.email": { category: "verification", essential: true, email: true },
  "verification.approved": { category: "verification", essential: true, email: true },
  "verification.rejected": { category: "verification", essential: true, email: true },
  "application.submitted": { category: "application", essential: true, email: true },
  "application.received": { category: "application", essential: true, email: true },
  "application.status": { category: "application", essential: true, email: true },
  "application.withdrawn": { category: "application", essential: true, email: true },
  "interview.scheduled": { category: "application", essential: true, email: true },
  "interview.rescheduled": { category: "application", essential: true, email: true },
  "interview.cancelled": { category: "application", essential: true, email: true },
  "opportunity.approved": { category: "opportunity", essential: true, email: true },
  "opportunity.rejected": { category: "opportunity", essential: true, email: true },
  "opportunity.paused": { category: "opportunity", essential: true, email: true },
  "opportunity.closed": { category: "opportunity", essential: true, email: true },
  "employer.approved": { category: "opportunity", essential: true, email: true },
  "employer.rejected": { category: "opportunity", essential: true, email: true },
  "employer.suspended": { category: "opportunity", essential: true, email: true },
  "employer.deactivated": { category: "opportunity", essential: true, email: true },
  "admin.registration": { category: "admin", essential: true, email: true },
  "admin.verification": { category: "admin", essential: true, email: true },
  "admin.submission": { category: "admin", essential: true, email: true },
  "saved.deadline": { category: "saved_job", essential: false, email: true },
  "recommendation.ready": { category: "recommendation", essential: false, email: false },
  "counselling.booked": { category: "counselling", essential: true, email: true },
  "counselling.approved": { category: "counselling", essential: true, email: true },
  "counselling.rejected": { category: "counselling", essential: true, email: true },
  "counselling.rescheduled": { category: "counselling", essential: true, email: true },
  "counselling.cancelled": { category: "counselling", essential: true, email: true },
  "counselling.completed": { category: "counselling", essential: true, email: true },
  "counselling.reminder": { category: "counselling", essential: true, email: true },
  "clinic.decision": { category: "clinic", essential: true, email: true },
  "siwes.status": { category: "siwes", essential: true, email: true },
  "survey.outcome": { category: "survey", essential: true, email: true },
  "content.published": { category: "content", essential: false, email: false },
  "privacy.updated": { category: "privacy", essential: true, email: true },
  "import.invited": { category: "verification", essential: true, email: true },
  "kernel.test": { category: "system", essential: true, email: true },
} as const

export type NotificationEventType = keyof typeof NOTIFICATION_CATALOGUE

export const PREFERENCE_CATEGORIES = [
  "saved_job",
  "recommendation",
  "opportunity",
] as const

const CONFIDENTIAL_PATTERNS = [
  /password/i,
  /reset token/i,
  /session token/i,
  /case[- ]note/i,
]

const catalogueEntry = (eventType: string) =>
  NOTIFICATION_CATALOGUE[eventType as NotificationEventType] ?? {
    category: "system",
    essential: true,
    email: true,
  }

export const hasConfidentialCopy = (text: string) =>
  CONFIDENTIAL_PATTERNS.some((pattern) => pattern.test(text))

const assertSafeCopy = (title: string, body: string) => {
  if (hasConfidentialCopy(`${title} ${body}`)) {
    throw new Error("Notification copy contains confidential details")
  }
}

const preferenceFor = async (accountId: string, category: string) => {
  const db = getDb()
  const [row] = await db
    .select()
    .from(notificationPreferences)
    .where(
      and(
        eq(notificationPreferences.accountId, accountId),
        eq(notificationPreferences.eventCategory, category),
      ),
    )
  return {
    emailEnabled: row?.emailEnabled ?? true,
    inAppEnabled: row?.inAppEnabled ?? true,
  }
}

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
  assertSafeCopy(input.title, input.body)
  const entry = catalogueEntry(input.eventType)
  const preference = await preferenceFor(input.recipientAccountId, entry.category)
  const version = input.eventVersion ?? "1"
  const idempotencyKey = `${input.eventType}:${input.entityId}:${input.recipientAccountId}:${version}`
  const db = getDb()
  if (entry.essential || preference.inAppEnabled) {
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
  }

  const emailWanted = input.sendEmail && entry.email
  const emailAllowed = entry.essential || preference.emailEnabled
  if (emailWanted && emailAllowed) {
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

export const notifyAdministrators = async (input: {
  eventType: string
  entityId: string
  eventVersion?: string
  title: string
  body: string
  href?: string
}) => {
  const db = getDb()
  const admins = await db.select().from(accounts).where(eq(accounts.role, "casec_admin"))
  for (const admin of admins) {
    if (admin.status !== "active") continue
    await notifyRecipient({
      recipientAccountId: admin.id,
      recipientEmail: admin.email,
      eventType: input.eventType,
      entityId: input.entityId,
      eventVersion: input.eventVersion,
      title: input.title,
      body: input.body,
      href: input.href,
      sendEmail: true,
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

export const listPreferences = async (accountId: string) => {
  const db = getDb()
  const rows = await db
    .select()
    .from(notificationPreferences)
    .where(eq(notificationPreferences.accountId, accountId))
  return PREFERENCE_CATEGORIES.map((category) => {
    const row = rows.find((item) => item.eventCategory === category)
    return {
      eventCategory: category,
      emailEnabled: row?.emailEnabled ?? true,
      inAppEnabled: row?.inAppEnabled ?? true,
    }
  })
}

export const updatePreference = async (input: {
  accountId: string
  eventCategory: string
  emailEnabled: boolean
  inAppEnabled: boolean
}) => {
  if (!(PREFERENCE_CATEGORIES as readonly string[]).includes(input.eventCategory)) {
    throw new Error("This notification category cannot be changed")
  }
  const db = getDb()
  await db
    .insert(notificationPreferences)
    .values({
      accountId: input.accountId,
      eventCategory: input.eventCategory,
      emailEnabled: input.emailEnabled,
      inAppEnabled: input.inAppEnabled,
    })
    .onConflictDoUpdate({
      target: [notificationPreferences.accountId, notificationPreferences.eventCategory],
      set: {
        emailEnabled: input.emailEnabled,
        inAppEnabled: input.inAppEnabled,
        updatedAt: new Date(),
      },
    })
  return listPreferences(input.accountId)
}
