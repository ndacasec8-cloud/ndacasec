import { and, desc, eq } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import {
  accounts,
  applications,
  notificationJobs,
  opportunities,
  savedOpportunities,
} from "@/server/db/schema"
import { enqueueJob } from "@/server/jobs/queue"
import { writeAudit } from "@/server/services/audit"
import { notifyRecipient } from "@/server/services/notifications"
import { getSetting } from "@/server/services/settings"
import type { PortalAccount } from "@/server/services/accounts"

const APPLICANT_ROLES = new Set(["student", "alumni"])

const parseWindowMs = (window: string): number => {
  const match = /^(\d+)(d|h)$/.exec(window)
  if (!match) throw new Error("Deadline alert window is invalid")
  const amount = Number(match[1])
  return match[2] === "d" ? amount * 24 * 60 * 60 * 1000 : amount * 60 * 60 * 1000
}

const assertApplicant = (account: PortalAccount) => {
  if (!APPLICANT_ROLES.has(account.role)) {
    throw new Error("Only students and alumni can save opportunities")
  }
  if (account.status !== "active") {
    throw new Error("Account verification is required")
  }
}

const loadOpenListing = async (opportunityId: string) => {
  const db = getDb()
  const [listing] = await db.select().from(opportunities).where(eq(opportunities.id, opportunityId))
  if (!listing || listing.status !== "approved" || listing.deadline.getTime() <= Date.now()) {
    throw new Error("Opportunity not found")
  }
  return listing
}

export const saveOpportunity = async (account: PortalAccount, opportunityId: string) => {
  assertApplicant(account)
  const listing = await loadOpenListing(opportunityId)
  const db = getDb()
  await db
    .insert(savedOpportunities)
    .values({ accountId: account.id, opportunityId })
    .onConflictDoNothing()
  const windows = (await getSetting("deadlineAlertWindows")) as string[]
  for (const window of windows) {
    const fireAt = new Date(listing.deadline.getTime() - parseWindowMs(window))
    if (fireAt.getTime() <= Date.now()) continue
    await enqueueJob({
      jobType: "deadline_alert",
      idempotencyKey: `saved.deadline:${opportunityId}:${account.id}:${window}`,
      payload: {
        accountId: account.id,
        opportunityId,
        window,
      },
    })
    await db
      .update(notificationJobs)
      .set({ nextRunAt: fireAt, updatedAt: new Date() })
      .where(
        eq(
          notificationJobs.idempotencyKey,
          `saved.deadline:${opportunityId}:${account.id}:${window}`,
        ),
      )
  }
  await writeAudit({
    actorAccountId: account.id,
    actorUserId: account.userId,
    action: "saved.created",
    entityType: "opportunity",
    entityId: opportunityId,
  })
  return { ok: true }
}

export const unsaveOpportunity = async (account: PortalAccount, opportunityId: string) => {
  assertApplicant(account)
  const db = getDb()
  await db
    .delete(savedOpportunities)
    .where(
      and(
        eq(savedOpportunities.accountId, account.id),
        eq(savedOpportunities.opportunityId, opportunityId),
      ),
    )
  await writeAudit({
    actorAccountId: account.id,
    actorUserId: account.userId,
    action: "saved.removed",
    entityType: "opportunity",
    entityId: opportunityId,
  })
  return { ok: true }
}

export const listSavedOpportunities = async (account: PortalAccount) => {
  assertApplicant(account)
  const db = getDb()
  return db
    .select({
      id: savedOpportunities.id,
      opportunityId: opportunities.id,
      title: opportunities.title,
      location: opportunities.location,
      deadline: opportunities.deadline,
      status: opportunities.status,
      savedAt: savedOpportunities.createdAt,
    })
    .from(savedOpportunities)
    .innerJoin(opportunities, eq(opportunities.id, savedOpportunities.opportunityId))
    .where(eq(savedOpportunities.accountId, account.id))
    .orderBy(desc(savedOpportunities.createdAt))
}

export const deliverDeadlineAlert = async (input: {
  accountId: string
  opportunityId: string
  window: string
}) => {
  const db = getDb()
  const [saved] = await db
    .select()
    .from(savedOpportunities)
    .where(
      and(
        eq(savedOpportunities.accountId, input.accountId),
        eq(savedOpportunities.opportunityId, input.opportunityId),
      ),
    )
  if (!saved) return { sent: false, reason: "unsaved" }
  const [listing] = await db
    .select()
    .from(opportunities)
    .where(eq(opportunities.id, input.opportunityId))
  if (!listing || listing.status !== "approved" || listing.deadline.getTime() <= Date.now()) {
    return { sent: false, reason: "closed" }
  }
  const [applied] = await db
    .select()
    .from(applications)
    .where(
      and(
        eq(applications.applicantAccountId, input.accountId),
        eq(applications.opportunityId, input.opportunityId),
      ),
    )
  if (applied && applied.status !== "withdrawn") {
    return { sent: false, reason: "applied" }
  }
  const [account] = await db.select().from(accounts).where(eq(accounts.id, input.accountId))
  if (!account) return { sent: false, reason: "missing" }
  await notifyRecipient({
    recipientAccountId: account.id,
    recipientEmail: account.email,
    eventType: "saved.deadline",
    entityId: `${listing.id}:${input.window}`,
    title: "Saved opportunity deadline approaching",
    body: `${listing.title} closes soon.`,
    href: `/opportunities/${listing.id}`,
    sendEmail: true,
  })
  return { sent: true }
}

export const scanDeadlineAlerts = async () => {
  const db = getDb()
  const windows = (await getSetting("deadlineAlertWindows")) as string[]
  const saved = await db.select().from(savedOpportunities)
  let sent = 0
  for (const row of saved) {
    const [listing] = await db
      .select()
      .from(opportunities)
      .where(eq(opportunities.id, row.opportunityId))
    if (!listing) continue
    for (const window of windows) {
      const fireAt = listing.deadline.getTime() - parseWindowMs(window)
      if (Date.now() < fireAt) continue
      const result = await deliverDeadlineAlert({
        accountId: row.accountId,
        opportunityId: row.opportunityId,
        window,
      })
      if (result.sent) sent += 1
    }
  }
  return sent
}
