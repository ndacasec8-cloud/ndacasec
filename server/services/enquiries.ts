import { and, desc, eq, ilike, inArray, sql } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import { rateLimits, supportEnquiries, supportEnquiryMessages } from "@/server/db/schema"
import { enqueueJob } from "@/server/jobs/queue"
import { isCentreAdmin } from "@/server/auth/roles"
import { writeAudit } from "@/server/services/audit"
import type { PortalAccount } from "@/server/services/accounts"

const hitRateLimit = async (key: string) => {
  const db = getDb()
  const now = Date.now()
  const [row] = await db.select().from(rateLimits).where(eq(rateLimits.key, key))
  if (row && now - row.lastRequest < 60 * 60 * 1000 && row.count >= 5) {
    throw new Error("Too many enquiries are not allowed right now.")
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

const assertEmail = (value: string) => {
  const email = value.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
    throw new Error("Email address is invalid")
  }
  return email
}

export const submitEnquiry = async (input: {
  name: string
  email: string
  subject: string
  message: string
  website?: string
  ip?: string
  accountId?: string
}) => {
  if (input.website?.trim()) {
    return { message: "Thank you. The centre has received your enquiry." }
  }
  const name = input.name.trim()
  const subject = input.subject.trim()
  const message = input.message.trim()
  if (!name || name.length > 120 || !subject || subject.length > 160 || !message || message.length > 4000) {
    throw new Error("Enquiry details are required")
  }
  const email = assertEmail(input.email)
  await hitRateLimit(`enquiry:${input.ip || "unknown"}:${email}`)
  const db = getDb()
  const [created] = await db
    .insert(supportEnquiries)
    .values({
      name,
      email,
      subject,
      message,
      status: "open",
      accountId: input.accountId ?? null,
    })
    .returning()
  await db.insert(supportEnquiryMessages).values({
    enquiryId: created.id,
    authorAccountId: input.accountId ?? null,
    body: message,
  })
  return { message: "Thank you. The centre has received your enquiry." }
}

export const listEnquiries = async (input: {
  actor: PortalAccount
  status?: string
  category?: string
  from?: string
  to?: string
  page?: number
  pageSize?: number
}) => {
  if (!isCentreAdmin(input.actor.role)) throw new Error("Enquiry not found")
  const db = getDb()
  const page = Math.max(1, input.page ?? 1)
  const pageSize = Math.min(50, Math.max(1, input.pageSize ?? 20))
  const from = input.from ? new Date(input.from) : null
  const to = input.to ? new Date(input.to) : null
  const where = and(
    input.status ? eq(supportEnquiries.status, input.status) : undefined,
    input.category ? ilike(supportEnquiries.subject, `%${input.category}%`) : undefined,
    from && !Number.isNaN(from.getTime()) ? sql`${supportEnquiries.createdAt} >= ${from}` : undefined,
    to && !Number.isNaN(to.getTime()) ? sql`${supportEnquiries.createdAt} <= ${to}` : undefined,
  )
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(supportEnquiries)
    .where(where)
  const rows = await db
    .select()
    .from(supportEnquiries)
    .where(where)
    .orderBy(desc(supportEnquiries.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize)
  return { rows, total: Number(count), page, pageSize }
}

export const closeEnquiry = async (input: { actor: PortalAccount; id: string }) => {
  if (!isCentreAdmin(input.actor.role)) throw new Error("Enquiry not found")
  const db = getDb()
  const [existing] = await db.select().from(supportEnquiries).where(eq(supportEnquiries.id, input.id))
  if (!existing) throw new Error("Enquiry not found")
  if (existing.status === "closed") return existing
  const [updated] = await db
    .update(supportEnquiries)
    .set({
      status: "closed",
      closedAt: new Date(),
      closedBy: input.actor.id,
      updatedAt: new Date(),
    })
    .where(and(eq(supportEnquiries.id, input.id), eq(supportEnquiries.status, "open")))
    .returning()
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "support.enquiry_closed",
    entityType: "support_enquiry",
    entityId: input.id,
  })
  return updated ?? existing
}

export const replyToEnquiry = async (input: { actor: PortalAccount; id: string; body: string }) => {
  if (!isCentreAdmin(input.actor.role)) throw new Error("Enquiry not found")
  const body = input.body.trim()
  if (!body || body.length > 4000) throw new Error("A reply is required")
  const db = getDb()
  const [enquiry] = await db.select().from(supportEnquiries).where(eq(supportEnquiries.id, input.id))
  if (!enquiry) throw new Error("Enquiry not found")
  if (enquiry.status === "closed") throw new Error("This enquiry is closed")
  await db.insert(supportEnquiryMessages).values({
    enquiryId: enquiry.id,
    authorAccountId: input.actor.id,
    body,
  })
  const [updated] = await db
    .update(supportEnquiries)
    .set({ status: "answered", updatedAt: new Date() })
    .where(eq(supportEnquiries.id, enquiry.id))
    .returning()
  await enqueueJob({
    jobType: "send_email",
    idempotencyKey: `enquiry.reply:${enquiry.id}:${Date.now()}`,
    payload: {
      to: enquiry.email,
      title: `Reply: ${enquiry.subject}`,
      body: `The centre replied to your enquiry.\n\n${body}`,
    },
  })
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "support.enquiry_replied",
    entityType: "support_enquiry",
    entityId: enquiry.id,
  })
  return updated
}

export const listOwnEnquiries = async (account: PortalAccount) => {
  const db = getDb()
  const rows = await db
    .select()
    .from(supportEnquiries)
    .where(eq(supportEnquiries.accountId, account.id))
    .orderBy(desc(supportEnquiries.createdAt))
  const messages = rows.length
    ? await db
        .select()
        .from(supportEnquiryMessages)
        .where(inArray(supportEnquiryMessages.enquiryId, rows.map((row) => row.id)))
        .orderBy(supportEnquiryMessages.createdAt)
    : []
  return rows.map((row) => ({
    ...row,
    messages: messages.filter((message) => message.enquiryId === row.id),
  }))
}

export const followUpEnquiry = async (input: { account: PortalAccount; id: string; body: string }) => {
  const body = input.body.trim()
  if (!body || body.length > 4000) throw new Error("A follow-up message is required")
  const db = getDb()
  const [enquiry] = await db.select().from(supportEnquiries).where(eq(supportEnquiries.id, input.id))
  if (!enquiry || enquiry.accountId !== input.account.id) throw new Error("Enquiry not found")
  if (enquiry.status === "closed") throw new Error("This enquiry is closed")
  await db.insert(supportEnquiryMessages).values({
    enquiryId: enquiry.id,
    authorAccountId: input.account.id,
    body,
  })
  await db
    .update(supportEnquiries)
    .set({ status: "open", updatedAt: new Date() })
    .where(eq(supportEnquiries.id, enquiry.id))
  return { ok: true }
}

export const listEnquiryThread = async (actor: PortalAccount, enquiryId: string) => {
  if (!isCentreAdmin(actor.role)) throw new Error("Enquiry not found")
  const db = getDb()
  return db
    .select()
    .from(supportEnquiryMessages)
    .where(eq(supportEnquiryMessages.enquiryId, enquiryId))
    .orderBy(supportEnquiryMessages.createdAt)
}
