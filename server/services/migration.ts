import { createHash, randomBytes } from "node:crypto"
import { hashPassword } from "better-auth/crypto"
import { eq } from "drizzle-orm"
import { getAppUrl } from "@/server/config/env"
import { getDb } from "@/server/db/client"
import {
  accounts,
  authAccounts,
  importJobs,
  organisations,
  opportunities,
  passwordSetupTokens,
  users,
} from "@/server/db/schema"
import { parseCsv } from "@/server/identity/csv"
import { writeAudit } from "@/server/services/audit"
import { notifyRecipient } from "@/server/services/notifications"
import type { PortalAccount } from "@/server/services/accounts"
import { isCentreAdmin } from "@/server/auth/roles"

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex")

export const MIGRATION_TEMPLATES = {
  students: "email,full_name,matric_number,department,level",
  employers: "name,cac_number,official_email,contact_person",
  opportunities: "title,category_slug,location,deadline,organisation_cac",
  alumni: "email,full_name,matric_number,department,graduation_year",
} as const

const inviteImportedUser = async (accountId: string, email: string) => {
  const token = randomBytes(32).toString("hex")
  const db = getDb()
  await db.insert(passwordSetupTokens).values({
    accountId,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  })
  await notifyRecipient({
    recipientAccountId: accountId,
    recipientEmail: email,
    eventType: "import.invited",
    entityId: accountId,
    title: "Finish account setup",
    body: "An account was created for you. Use the invitation link to finish setup.",
    href: `${getAppUrl()}/set-password?token=${token}`,
    sendEmail: true,
  })
  return token
}

const createImportedAccount = async (input: {
  email: string
  fullName: string
  role: "student" | "alumni" | "employer"
  matricNumber?: string
  faculty?: string
  department?: string
  level?: string
  graduationYear?: number
  organisationId?: string
}) => {
  const db = getDb()
  const email = input.email.trim().toLowerCase()
  const [existing] = await db.select().from(accounts).where(eq(accounts.email, email))
  if (existing) throw new Error("An account with this email already exists")
  const passwordHash = await hashPassword(randomBytes(24).toString("hex"))
  const [user] = await db
    .insert(users)
    .values({ name: input.fullName, email, emailVerified: true })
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
      role: input.role,
      status: "active",
      fullName: input.fullName,
      email,
      matricNumber: input.matricNumber ?? null,
      faculty: input.faculty ?? null,
      department: input.department ?? null,
      level: input.level ?? null,
      graduationYear: input.graduationYear ?? null,
      organisationId: input.organisationId ?? null,
    })
    .returning()
  await inviteImportedUser(account.id, email)
  return account
}

export const importMigrationCsv = async (input: {
  actor: PortalAccount
  kind: keyof typeof MIGRATION_TEMPLATES
  csv: string
}) => {
  if (!isCentreAdmin(input.actor.role)) throw new Error("Import not found")
  const rows = parseCsv(input.csv)
  const errors: { line: number; message: string }[] = []
  let accepted = 0
  const db = getDb()
  for (const [index, row] of rows.entries()) {
    try {
      if (input.kind === "students" || input.kind === "alumni") {
        if (!row.email || !row.full_name) throw new Error("email and full_name are required")
        await createImportedAccount({
          email: row.email,
          fullName: row.full_name,
          role: input.kind === "students" ? "student" : "alumni",
          matricNumber: row.matric_number,
          faculty: row.faculty,
          department: row.department,
          level: row.level,
          graduationYear: row.graduation_year ? Number(row.graduation_year) : undefined,
        })
      } else if (input.kind === "employers") {
        if (!row.name || !row.cac_number || !row.official_email) {
          throw new Error("name, cac_number, and official_email are required")
        }
        const [organisation] = await db
          .insert(organisations)
          .values({
            name: row.name,
            cacNumber: row.cac_number.toUpperCase(),
            officialEmail: row.official_email.toLowerCase(),
            contactPerson: row.contact_person || row.name,
            status: "approved",
          })
          .returning()
        await createImportedAccount({
          email: row.official_email,
          fullName: row.contact_person || row.name,
          role: "employer",
          organisationId: organisation.id,
        })
      } else if (input.kind === "opportunities") {
        if (!row.title || !row.deadline) throw new Error("title and deadline are required")
        await db.insert(opportunities).values({
          createdBy: input.actor.id,
          centreOwned: true,
          categorySlug: row.category_slug || "employment",
          title: row.title,
          description: row.title,
          requirements: "See listing",
          qualifications: "See listing",
          location: row.location || "Campus",
          applicationInstructions: "Apply in the portal",
          deadline: new Date(row.deadline),
          status: "approved",
        })
      }
      accepted += 1
    } catch (error) {
      errors.push({
        line: index + 2,
        message: error instanceof Error ? error.message : "Row failed",
      })
    }
  }
  const [job] = await db
    .insert(importJobs)
    .values({
      kind: input.kind === "opportunities" ? "opportunity" : input.kind === "employers" ? "employer" : input.kind === "alumni" ? "alumni" : "student",
      actorAccountId: input.actor.id,
      acceptedCount: accepted,
      rejectedCount: errors.length,
      errorReport: errors,
    })
    .returning()
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "migration.imported",
    entityType: "import_job",
    entityId: job.id,
    newValue: { kind: input.kind, accepted, rejected: errors.length },
  })
  return { job, accepted, errors }
}

export const setImportedPassword = async (token: string, password: string) => {
  const db = getDb()
  const [row] = await db
    .select()
    .from(passwordSetupTokens)
    .where(eq(passwordSetupTokens.tokenHash, hashToken(token)))
  if (!row || row.usedAt || row.expiresAt.getTime() < Date.now()) {
    throw new Error("Invitation is invalid or expired")
  }
  const { validatePassword } = await import("@/server/auth/password-policy")
  const [account] = await db.select().from(accounts).where(eq(accounts.id, row.accountId))
  if (!account) throw new Error("Account not found")
  const policy = validatePassword(password, account.email)
  if (!policy.ok) throw new Error(policy.message)
  const passwordHash = await hashPassword(password)
  await db
    .update(authAccounts)
    .set({ password: passwordHash })
    .where(eq(authAccounts.userId, account.userId))
  await db
    .update(passwordSetupTokens)
    .set({ usedAt: new Date() })
    .where(eq(passwordSetupTokens.id, row.id))
  return { ok: true }
}
