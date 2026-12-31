import { createHash, randomBytes } from "node:crypto"
import { hashPassword } from "better-auth/crypto"
import { eq } from "drizzle-orm"
import { getAppUrl } from "@/server/config/env"
import { getDb } from "@/server/db/client"
import { accounts, authAccounts, passwordSetupTokens, users } from "@/server/db/schema"
import { writeAudit } from "@/server/services/audit"
import { notifyRecipient } from "@/server/services/notifications"

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex")

export const bootstrapSystemAdmin = async (input: {
  email?: string
  fullName?: string
}) => {
  const email = input.email?.trim().toLowerCase()
  const fullName = input.fullName?.trim()
  if (!email || !fullName) {
    throw new Error("BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_NAME are required")
  }

  const db = getDb()
  const [existingAdmin] = await db
    .select()
    .from(accounts)
    .where(eq(accounts.role, "system_admin"))
    .limit(1)
  if (existingAdmin) {
    return { created: false, emailed: false, accountId: existingAdmin.id }
  }

  const [existingEmail] = await db.select().from(accounts).where(eq(accounts.email, email))
  if (existingEmail) {
    throw new Error("An account with this email already exists")
  }

  const passwordHash = await hashPassword(randomBytes(24).toString("hex"))
  const [user] = await db
    .insert(users)
    .values({ name: fullName, email, emailVerified: true })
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
      role: "system_admin",
      status: "active",
      fullName,
      email,
    })
    .returning()

  const token = randomBytes(32).toString("hex")
  await db.insert(passwordSetupTokens).values({
    accountId: account.id,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  })

  await writeAudit({
    actorAccountId: account.id,
    actorUserId: user.id,
    action: "admin.bootstrapped",
    entityType: "account",
    entityId: account.id,
    newValue: { role: "system_admin", email },
  })

  await notifyRecipient({
    recipientAccountId: account.id,
    recipientEmail: email,
    eventType: "import.invited",
    entityId: account.id,
    eventVersion: "bootstrap",
    title: "Finish account setup",
    body: "Your administrator account is ready. Use the one-time link to finish setup.",
    href: `${getAppUrl()}/set-password?token=${token}`,
    sendEmail: true,
  })

  return { created: true, emailed: true, accountId: account.id }
}
