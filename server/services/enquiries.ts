import { and, desc, eq, ilike, sql } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import { rateLimits, supportEnquiries } from "@/server/db/schema"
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
  await db.insert(supportEnquiries).values({
    name,
    email,
    subject,
    message,
    status: "open",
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
