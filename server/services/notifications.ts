import { and, desc, eq, sql } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import {
  accounts,
  notificationEventOverrides,
  notificationJobs,
  notificationPreferences,
  notifications,
} from "@/server/db/schema"
import { enqueueJob } from "@/server/jobs/queue"
import type { PortalAccount } from "@/server/services/accounts"
import { isCentreAdmin } from "@/server/auth/roles"
import { writeAudit } from "@/server/services/audit"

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
  "connection.updated": { category: "content", essential: true, email: false },
  "mentorship.updated": { category: "content", essential: true, email: false },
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

const LOCKED_EMAIL_CATEGORIES = new Set(["verification", "privacy", "registration"])

export const channelPolicyFor = (eventType: string) => {
  const entry = catalogueEntry(eventType)
  const emailLockedOn = entry.essential && entry.email && LOCKED_EMAIL_CATEGORIES.has(entry.category)
  return {
    ...entry,
    portalEditable: !entry.essential,
    emailEditable: !emailLockedOn,
    portalLockedOn: entry.essential,
    emailLockedOn,
  }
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

const eventChannels = async (eventType: string) => {
  const policy = channelPolicyFor(eventType)
  const db = getDb()
  const [override] = await db
    .select()
    .from(notificationEventOverrides)
    .where(eq(notificationEventOverrides.eventType, eventType))
  return {
    portalEnabled: policy.portalLockedOn ? true : (override?.portalEnabled ?? true),
    emailEnabled: policy.emailLockedOn
      ? true
      : (override?.emailEnabled ?? policy.email),
    policy,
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
  const channels = await eventChannels(input.eventType)
  const preference = await preferenceFor(input.recipientAccountId, channels.policy.category)
  const version = input.eventVersion ?? "1"
  const idempotencyKey = `${input.eventType}:${input.entityId}:${input.recipientAccountId}:${version}`
  const db = getDb()
  const portalWanted = channels.portalEnabled && (channels.policy.essential || preference.inAppEnabled)
  if (portalWanted) {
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

  const emailWanted = input.sendEmail && channels.emailEnabled
  const emailAllowed = channels.policy.essential || preference.emailEnabled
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
  const history = await listNotificationHistory(accountId, 1, 50)
  return history.rows
}

export const listNotificationHistory = async (accountId: string, page = 1, pageSize = 20) => {
  const db = getDb()
  const safePage = Math.max(1, page)
  const safeSize = Math.min(50, Math.max(1, pageSize))
  const where = eq(notifications.recipientAccountId, accountId)
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(notifications)
    .where(where)
  const rows = await db
    .select()
    .from(notifications)
    .where(where)
    .orderBy(desc(notifications.createdAt))
    .limit(safeSize)
    .offset((safePage - 1) * safeSize)
  return { rows, total: Number(count), page: safePage, pageSize: safeSize }
}

export const listNotificationEvents = async () => {
  const db = getDb()
  const overrides = await db.select().from(notificationEventOverrides)
  const byType = new Map(overrides.map((row) => [row.eventType, row]))
  return Object.entries(NOTIFICATION_CATALOGUE).map(([eventType, value]) => {
    const policy = channelPolicyFor(eventType)
    const override = byType.get(eventType)
    return {
      eventType,
      category: value.category,
      essential: value.essential,
      portalEnabled: policy.portalLockedOn ? true : (override?.portalEnabled ?? true),
      emailEnabled: policy.emailLockedOn ? true : (override?.emailEnabled ?? value.email),
      portalEditable: policy.portalEditable,
      emailEditable: policy.emailEditable,
    }
  })
}

export const saveNotificationEventChannels = async (input: {
  actor: PortalAccount
  eventType: string
  portalEnabled: boolean
  emailEnabled: boolean
}) => {
  if (!isCentreAdmin(input.actor.role)) throw new Error("Notification event not found")
  if (!(input.eventType in NOTIFICATION_CATALOGUE)) {
    throw new Error("Notification event not found")
  }
  const policy = channelPolicyFor(input.eventType)
  if (policy.portalLockedOn && !input.portalEnabled) {
    throw new Error("Portal delivery for this event cannot be turned off")
  }
  if ((policy.emailLockedOn || !policy.emailEditable) && !input.emailEnabled) {
    throw new Error("Email delivery for this event cannot be turned off")
  }
  const portalEnabled = policy.portalLockedOn ? true : input.portalEnabled
  const emailEnabled = policy.emailLockedOn ? true : input.emailEnabled
  if (!portalEnabled && !emailEnabled) {
    throw new Error("Keep at least one delivery channel for this event")
  }
  const db = getDb()
  await db
    .insert(notificationEventOverrides)
    .values({
      eventType: input.eventType,
      portalEnabled,
      emailEnabled,
      updatedBy: input.actor.id,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: notificationEventOverrides.eventType,
      set: {
        portalEnabled,
        emailEnabled,
        updatedBy: input.actor.id,
        updatedAt: new Date(),
      },
    })
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "notifications.event_channels_updated",
    entityType: "notification_event",
    entityId: input.eventType,
    newValue: { portalEnabled, emailEnabled },
  })
  const events = await listNotificationEvents()
  return events.find((row) => row.eventType === input.eventType)
}

export const listDeliveryLog = async (input: {
  actor: PortalAccount
  status?: string
  channel?: string
  template?: string
  from?: string
  to?: string
  page?: number
  pageSize?: number
}) => {
  if (!isCentreAdmin(input.actor.role)) throw new Error("Delivery log not found")
  const db = getDb()
  const page = Math.max(1, input.page ?? 1)
  const pageSize = Math.min(50, Math.max(1, input.pageSize ?? 20))
  const from = input.from ? new Date(input.from) : null
  const to = input.to ? new Date(input.to) : null
  const channelJob =
    input.channel === "portal"
      ? "send_portal"
      : input.channel === "email" || !input.channel
        ? "send_email"
        : input.channel
  const where = and(
    input.channel ? eq(notificationJobs.jobType, channelJob) : eq(notificationJobs.jobType, "send_email"),
    input.status ? eq(notificationJobs.status, input.status) : undefined,
    input.template ? sql`(${notificationJobs.payload}->>'title') ilike ${`%${input.template}%`}` : undefined,
    from && !Number.isNaN(from.getTime()) ? sql`${notificationJobs.createdAt} >= ${from}` : undefined,
    to && !Number.isNaN(to.getTime()) ? sql`${notificationJobs.createdAt} <= ${to}` : undefined,
  )
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(notificationJobs)
    .where(where)
  const rows = await db
    .select({
      id: notificationJobs.id,
      status: notificationJobs.status,
      attemptCount: notificationJobs.attemptCount,
      lastError: notificationJobs.lastError,
      payload: notificationJobs.payload,
      createdAt: notificationJobs.createdAt,
      updatedAt: notificationJobs.updatedAt,
    })
    .from(notificationJobs)
    .where(where)
    .orderBy(desc(notificationJobs.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize)
  return {
    rows: rows.map((row) => {
      const payload = row.payload as {
        to?: string
        title?: string
        sensitive?: boolean
        scrubbed?: boolean
        body?: string
        text?: string
        html?: string
      }
      const retryable =
        row.status === "failed" &&
        !payload.scrubbed &&
        Boolean(payload.body || payload.text || payload.html || payload.title)
      return {
        id: row.id,
        recipient: payload.to ?? "Unknown",
        title: payload.title ?? "Email",
        status: row.status,
        attemptCount: row.attemptCount,
        lastError: row.lastError,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        retryable,
      }
    }),
    total: Number(count),
    page,
    pageSize,
  }
}

export const retryFailedDelivery = async (input: { actor: PortalAccount; id: string }) => {
  if (!isCentreAdmin(input.actor.role)) throw new Error("Delivery log not found")
  const db = getDb()
  const [job] = await db.select().from(notificationJobs).where(eq(notificationJobs.id, input.id))
  if (!job || job.jobType !== "send_email") throw new Error("Delivery log not found")
  if (job.status !== "failed") throw new Error("Only failed deliveries can be retried")
  const payload = job.payload as { scrubbed?: boolean; body?: string; text?: string; html?: string; title?: string }
  if (payload.scrubbed || !(payload.body || payload.text || payload.html || payload.title)) {
    throw new Error("This delivery cannot be retried because the message content was removed")
  }
  const [updated] = await db
    .update(notificationJobs)
    .set({
      status: "pending",
      attemptCount: 0,
      lastError: null,
      nextRunAt: new Date(),
      updatedAt: new Date(),
    })
    .where(and(eq(notificationJobs.id, input.id), eq(notificationJobs.status, "failed")))
    .returning()
  if (!updated) throw new Error("Delivery log not found")
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "notifications.delivery_retried",
    entityType: "notification_job",
    entityId: input.id,
  })
  return { id: updated.id, status: updated.status }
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

export const markAllNotificationsRead = async (accountId: string) => {
  const db = getDb()
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.recipientAccountId, accountId), sql`${notifications.readAt} IS NULL`))
}

export const unreadNotificationCount = async (accountId: string) => {
  const db = getDb()
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(notifications)
    .where(and(eq(notifications.recipientAccountId, accountId), sql`${notifications.readAt} IS NULL`))
  return Number(count)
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
