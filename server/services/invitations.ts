import { createHash, randomBytes } from "node:crypto"
import { hashPassword } from "better-auth/crypto"
import { and, desc, eq, gt, inArray, isNull } from "drizzle-orm"
import { z } from "zod"
import { invitableRoles } from "@/server/auth/account-policy"
import { validatePassword } from "@/server/auth/password-policy"
import { STAFF_ROLES, type Role } from "@/server/auth/roles"
import { getAppUrl } from "@/server/config/env"
import { getDb } from "@/server/db/client"
import { accounts, authAccounts, staffInvitations, users } from "@/server/db/schema"
import { enqueueJob } from "@/server/jobs/queue"
import { writeAudit } from "@/server/services/audit"
import type { PortalAccount } from "@/server/services/accounts"
import { isUuid } from "@/ui/query"

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex")

const SYSTEM_ADMIN_ONLY = "You cannot do this. Only a system administrator can invite system administrators."

const isWaiting = () => and(isNull(staffInvitations.acceptedAt), gt(staffInvitations.expiresAt, new Date()))

const assertMayManage = (actor: PortalAccount, invitation: { role: string }) => {
  if (!invitableRoles(actor).some((role) => role === invitation.role)) throw new Error(SYSTEM_ADMIN_ONLY)
}

export const listWaitingInvitations = async () =>
  getDb()
    .select({
      id: staffInvitations.id,
      email: staffInvitations.email,
      role: staffInvitations.role,
      invitedBy: accounts.fullName,
      createdAt: staffInvitations.createdAt,
      expiresAt: staffInvitations.expiresAt,
    })
    .from(staffInvitations)
    .innerJoin(accounts, eq(accounts.id, staffInvitations.invitedBy))
    .where(isWaiting())
    .orderBy(desc(staffInvitations.createdAt))

export const cancelInvitation = async (invitationId: string, actor: PortalAccount) => {
  await getDb().transaction(async (tx) => {
    const [invitation] = isUuid(invitationId)
      ? await tx
          .select()
          .from(staffInvitations)
          .where(and(eq(staffInvitations.id, invitationId), isWaiting()))
          .for("update")
      : []
    if (!invitation) throw new Error("Invitation not found")
    assertMayManage(actor, invitation)
    await tx
      .update(staffInvitations)
      .set({ expiresAt: new Date() })
      .where(eq(staffInvitations.id, invitation.id))
    await writeAudit(
      {
        actorAccountId: actor.id,
        actorUserId: actor.userId,
        action: "staff.invitation_cancelled",
        entityType: "staff_invitation",
        entityId: invitation.id,
        previousValue: { email: invitation.email, role: invitation.role },
      },
      tx,
    )
  })
}

export const inviteStaff = async (input: {
  email: string
  role: Role
  actor: PortalAccount
}) => {
  if (!STAFF_ROLES.includes(input.role)) {
    throw new Error("Only staff roles are allowed in an invitation")
  }
  if (!invitableRoles(input.actor).includes(input.role)) {
    throw new Error(SYSTEM_ADMIN_ONLY)
  }
  const email = input.email.trim().toLowerCase()
  if (!z.email().safeParse(email).success) {
    throw new Error("A valid email address is required")
  }
  const db = getDb()
  const [existing] = await db.select().from(accounts).where(eq(accounts.email, email))
  if (existing) {
    throw new Error("An account with this email already exists")
  }
  const token = randomBytes(32).toString("hex")
  const invitation = await db.transaction(async (tx) => {
    const waiting = await tx
      .select()
      .from(staffInvitations)
      .where(and(eq(staffInvitations.email, email), isWaiting()))
      .for("update")
    for (const earlier of waiting) assertMayManage(input.actor, earlier)
    if (waiting.length > 0) {
      await tx
        .update(staffInvitations)
        .set({ expiresAt: new Date() })
        .where(inArray(staffInvitations.id, waiting.map((earlier) => earlier.id)))
    }
    const [created] = await tx
      .insert(staffInvitations)
      .values({
        email,
        role: input.role,
        tokenHash: hashToken(token),
        invitedBy: input.actor.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      })
      .returning()
    return created
  })
  const href = `${getAppUrl()}/invite?token=${token}`
  await enqueueJob({
    jobType: "send_email",
    idempotencyKey: `email:staff_invite:${invitation.id}:${email}:1`,
    payload: {
      to: email,
      title: "Staff invitation",
      body: "Use the invitation link to set your password and activate the staff account.",
      href,
    },
  })
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "staff.invited",
    entityType: "staff_invitation",
    entityId: invitation.id,
    newValue: { email, role: input.role },
  })
  return { invitationId: invitation.id, token }
}

export const acceptInvitation = async (input: {
  token: string
  fullName: string
  password: string
  privacyAccepted: boolean
}) => {
  if (!input.privacyAccepted) {
    throw new Error("Privacy notice acknowledgement is required")
  }
  const db = getDb()
  const [invitation] = await db
    .select()
    .from(staffInvitations)
    .where(eq(staffInvitations.tokenHash, hashToken(input.token)))
  if (!invitation || invitation.acceptedAt || invitation.expiresAt.getTime() < Date.now()) {
    throw new Error("Invitation is invalid or expired")
  }
  const policy = validatePassword(input.password, invitation.email)
  if (!policy.ok) {
    throw new Error(policy.message)
  }
  const passwordHash = await hashPassword(input.password)
  const [user] = await db
    .insert(users)
    .values({
      name: input.fullName.trim(),
      email: invitation.email,
      emailVerified: true,
    })
    .returning()
  await db.insert(authAccounts).values({
    userId: user.id,
    accountId: user.id,
    providerId: "credential",
    password: passwordHash,
  })
  const [account] = await db
    .insert(accounts)
    .values({
      userId: user.id,
      role: invitation.role,
      status: "active",
      fullName: input.fullName.trim(),
      email: invitation.email,
      privacyNoticeVersion: "draft-1",
      privacyAcceptedAt: new Date(),
    })
    .returning()
  await db
    .update(staffInvitations)
    .set({ acceptedAt: new Date() })
    .where(eq(staffInvitations.id, invitation.id))
  await writeAudit({
    actorAccountId: account.id,
    actorUserId: user.id,
    action: "staff.invitation_accepted",
    entityType: "account",
    entityId: account.id,
    newValue: { role: invitation.role },
  })
  return { accountId: account.id }
}
