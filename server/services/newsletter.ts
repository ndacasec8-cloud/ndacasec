import { createHash, randomBytes } from "node:crypto"
import { and, desc, eq, ilike, sql } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import { newsletterIssues, newsletterSubscribers, rateLimits } from "@/server/db/schema"
import { isCentreAdmin } from "@/server/auth/roles"
import { getAppUrl } from "@/server/config/env"
import { enqueueJob } from "@/server/jobs/queue"
import { writeAudit } from "@/server/services/audit"
import type { PortalAccount } from "@/server/services/accounts"
import { isUuid } from "@/ui/query"

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex")

const normaliseEmail = (value: string) => value.trim().toLowerCase()

const assertEmail = (value: string) => {
  const email = normaliseEmail(value)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
    throw new Error("Email address is invalid")
  }
  return email
}

const hitRateLimit = async (key: string) => {
  const db = getDb()
  const now = Date.now()
  const [row] = await db.select().from(rateLimits).where(eq(rateLimits.key, key))
  if (row && now - row.lastRequest < 60 * 60 * 1000 && row.count >= 5) {
    throw new Error("Too many subscription attempts are not allowed right now.")
  }
  if (!row || now - row.lastRequest >= 60 * 60 * 1000) {
    await db
      .insert(rateLimits)
      .values({ key, count: 1, lastRequest: now })
      .onConflictDoUpdate({
        target: rateLimits.key,
        set: { count: 1, lastRequest: now },
      })
    return
  }
  await db
    .update(rateLimits)
    .set({ count: row.count + 1, lastRequest: now })
    .where(eq(rateLimits.key, key))
}

export const subscribeNewsletter = async (input: {
  email: string
  consent: boolean
  website?: string
  ip?: string
}) => {
  if (input.website?.trim()) {
    return { message: "Check your email to confirm the subscription." }
  }
  if (!input.consent) throw new Error("Consent is required")
  const email = assertEmail(input.email)
  await hitRateLimit(`newsletter:${input.ip || "unknown"}:${email}`)
  const db = getDb()
  const [existing] = await db.select().from(newsletterSubscribers).where(eq(newsletterSubscribers.email, email))
  if (existing?.status === "confirmed") {
    return { message: "Check your email to confirm the subscription." }
  }
  const token = randomBytes(24).toString("hex")
  const expires = new Date(Date.now() + 48 * 60 * 60 * 1000)
  const [row] = existing
    ? await db
        .update(newsletterSubscribers)
        .set({
          status: "pending",
          consentAt: new Date(),
          confirmTokenHash: hashToken(token),
          confirmExpiresAt: expires,
          updatedAt: new Date(),
        })
        .where(eq(newsletterSubscribers.id, existing.id))
        .returning()
    : await db
        .insert(newsletterSubscribers)
        .values({
          email,
          status: "pending",
          consentAt: new Date(),
          confirmTokenHash: hashToken(token),
          confirmExpiresAt: expires,
        })
        .returning()
  const href = `${getAppUrl().replace(/\/$/, "")}/newsletter/confirm?token=${token}`
  await enqueueJob({
    jobType: "send_email",
    idempotencyKey: `newsletter.confirm:${row.id}:${hashToken(token).slice(0, 16)}`,
    payload: {
      to: email,
      title: "Confirm your subscription",
      body: "Confirm this address to receive career updates. If you did not ask for this, ignore the message.",
      href,
    },
  })
  await writeAudit({
    action: "newsletter.subscribed",
    entityType: "newsletter_subscriber",
    entityId: row.id,
    missingActor: "no_account",
    newValue: { status: "pending" },
  })
  return { message: "Check your email to confirm the subscription." }
}

export const confirmNewsletter = async (token: string) => {
  if (!/^[a-f0-9]{48}$/.test(token)) throw new Error("This confirmation link is not valid")
  const db = getDb()
  const [row] = await db
    .select()
    .from(newsletterSubscribers)
    .where(eq(newsletterSubscribers.confirmTokenHash, hashToken(token)))
  if (!row || !row.confirmExpiresAt || row.confirmExpiresAt.getTime() < Date.now()) {
    throw new Error("This confirmation link is not valid")
  }
  await db
    .update(newsletterSubscribers)
    .set({
      status: "confirmed",
      confirmedAt: new Date(),
      confirmTokenHash: null,
      confirmExpiresAt: null,
      unsubscribeTokenHash: hashToken(randomBytes(24).toString("hex")),
      updatedAt: new Date(),
    })
    .where(eq(newsletterSubscribers.id, row.id))
  await writeAudit({
    action: "newsletter.confirmed",
    entityType: "newsletter_subscriber",
    entityId: row.id,
    missingActor: "no_account",
    newValue: { status: "confirmed" },
  })
  return { email: row.email }
}

export const listNewsletterSubscribers = async (input: { query?: string; status?: string } = {}) => {
  const term = input.query?.trim() ? `%${input.query.trim()}%` : null
  return getDb()
    .select({
      id: newsletterSubscribers.id,
      email: newsletterSubscribers.email,
      status: newsletterSubscribers.status,
      consentAt: newsletterSubscribers.consentAt,
      confirmedAt: newsletterSubscribers.confirmedAt,
    })
    .from(newsletterSubscribers)
    .where(
      and(
        input.status ? eq(newsletterSubscribers.status, input.status) : undefined,
        term ? ilike(newsletterSubscribers.email, term) : undefined,
      ),
    )
    .orderBy(desc(newsletterSubscribers.createdAt))
}

export const exportNewsletterCsv = async (actor: PortalAccount) => {
  void actor
  const rows = await listNewsletterSubscribers()
  const cell = (value: string) => (/[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value)
  return [
    "Email,Status,Consented,Confirmed",
    ...rows.map((row) =>
      [row.email, row.status, row.consentAt.toISOString(), row.confirmedAt?.toISOString() ?? ""].map(cell).join(","),
    ),
  ].join("\n")
}

export const newsletterSubscriberCount = async () => {
  const [{ count }] = await getDb().select({ count: sql<number>`count(*)` }).from(newsletterSubscribers)
  return Number(count)
}

const assertNewsletterAdmin = (actor: PortalAccount) => {
  if (!isCentreAdmin(actor.role)) throw new Error("Newsletter not found")
}

export const listNewsletterIssues = async (actor?: PortalAccount) => {
  const db = getDb()
  if (actor) {
    assertNewsletterAdmin(actor)
    return db.select().from(newsletterIssues).orderBy(desc(newsletterIssues.createdAt))
  }
  return db
    .select()
    .from(newsletterIssues)
    .where(eq(newsletterIssues.status, "sent"))
    .orderBy(desc(newsletterIssues.sentAt))
}

export const getNewsletterIssue = async (actor: PortalAccount, id: string) => {
  assertNewsletterAdmin(actor)
  if (!isUuid(id)) throw new Error("Newsletter not found")
  const [issue] = await getDb().select().from(newsletterIssues).where(eq(newsletterIssues.id, id))
  if (!issue) throw new Error("Newsletter not found")
  return issue
}

export const saveNewsletterIssue = async (input: {
  actor: PortalAccount
  id?: string
  subject: string
  body: string
}) => {
  assertNewsletterAdmin(input.actor)
  if (!input.subject.trim() || !input.body.trim()) throw new Error("Newsletter details are required")
  const db = getDb()
  if (input.id) {
    const [existing] = await db.select().from(newsletterIssues).where(eq(newsletterIssues.id, input.id))
    if (!existing || existing.status === "sent") throw new Error("Newsletter not found")
    const [updated] = await db
      .update(newsletterIssues)
      .set({ subject: input.subject.trim(), body: input.body.trim(), updatedAt: new Date() })
      .where(eq(newsletterIssues.id, input.id))
      .returning()
    return updated
  }
  const [created] = await db
    .insert(newsletterIssues)
    .values({
      subject: input.subject.trim(),
      body: input.body.trim(),
      status: "draft",
      createdBy: input.actor.id,
    })
    .returning()
  return created
}

export const testSendNewsletterIssue = async (input: { actor: PortalAccount; id: string }) => {
  assertNewsletterAdmin(input.actor)
  const db = getDb()
  const [issue] = await db.select().from(newsletterIssues).where(eq(newsletterIssues.id, input.id))
  if (!issue) throw new Error("Newsletter not found")
  await enqueueJob({
    jobType: "send_email",
    idempotencyKey: `newsletter.test:${issue.id}:${input.actor.id}:${Date.now()}`,
    payload: {
      to: input.actor.email,
      title: issue.subject,
      body: issue.body,
    },
  })
  return { ok: true }
}

export const sendNewsletterIssue = async (input: { actor: PortalAccount; id: string }) => {
  assertNewsletterAdmin(input.actor)
  const db = getDb()
  const [issue] = await db.select().from(newsletterIssues).where(eq(newsletterIssues.id, input.id))
  if (!issue || issue.status === "sent") throw new Error("Newsletter not found")
  const subscribers = await db
    .select()
    .from(newsletterSubscribers)
    .where(eq(newsletterSubscribers.status, "confirmed"))
  for (const subscriber of subscribers) {
    const token = randomBytes(24).toString("hex")
    await db
      .update(newsletterSubscribers)
      .set({ unsubscribeTokenHash: hashToken(token), updatedAt: new Date() })
      .where(eq(newsletterSubscribers.id, subscriber.id))
    const href = `${getAppUrl().replace(/\/$/, "")}/newsletter/unsubscribe?token=${token}`
    await enqueueJob({
      jobType: "send_email",
      idempotencyKey: `newsletter.issue:${issue.id}:${subscriber.id}`,
      payload: {
        to: subscriber.email,
        title: issue.subject,
        body: `${issue.body}\n\nUnsubscribe: ${href}`,
        href,
      },
    })
  }
  const [updated] = await db
    .update(newsletterIssues)
    .set({
      status: "sent",
      sentAt: new Date(),
      recipientCount: subscribers.length,
      updatedAt: new Date(),
    })
    .where(eq(newsletterIssues.id, issue.id))
    .returning()
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "newsletter.sent",
    entityType: "newsletter_issue",
    entityId: issue.id,
    newValue: { recipientCount: subscribers.length },
  })
  return updated
}

export const unsubscribeNewsletter = async (token: string) => {
  if (!/^[a-f0-9]{48}$/.test(token)) throw new Error("This unsubscribe link is not valid")
  const db = getDb()
  const [row] = await db
    .select()
    .from(newsletterSubscribers)
    .where(eq(newsletterSubscribers.unsubscribeTokenHash, hashToken(token)))
  if (!row) throw new Error("This unsubscribe link is not valid")
  await db
    .update(newsletterSubscribers)
    .set({ status: "unsubscribed", unsubscribeTokenHash: null, updatedAt: new Date() })
    .where(eq(newsletterSubscribers.id, row.id))
  return { ok: true }
}
