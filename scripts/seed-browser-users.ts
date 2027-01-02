import { config } from "dotenv"
import { hashPassword } from "better-auth/crypto"
import { and, eq } from "drizzle-orm"
import { createPortalUser, getAccountByEmail } from "../server/services/accounts"
import { closeDb, getDb } from "../server/db/client"
import { accounts, authAccounts, categories, users } from "../server/db/schema"
import { seedRolePermissions } from "../server/services/accounts"
import { seedSettings } from "../server/services/settings"

config({ path: ".env.local" })
config()

const PASSWORD = "Campus#Portal9"

const ensure = async (email: string, role: "student" | "alumni" | "employer" | "counsellor" | "casec_admin" | "system_admin", name: string) => {
  const existing = await getAccountByEmail(email)
  if (existing) {
    const db = getDb()
    const passwordHash = await hashPassword(PASSWORD)
    await db
      .update(authAccounts)
      .set({ password: passwordHash })
      .where(and(eq(authAccounts.userId, existing.userId), eq(authAccounts.providerId, "credential")))
    await db.update(users).set({ emailVerified: true, name }).where(eq(users.id, existing.userId))
    await db
      .update(accounts)
      .set({ status: "active", role, fullName: name })
      .where(eq(accounts.id, existing.id))
    return existing
  }
  return createPortalUser({
    email,
    password: PASSWORD,
    fullName: name,
    role,
    emailVerified: true,
  })
}

const run = async () => {
  await seedSettings()
  await seedRolePermissions()
  const db = getDb()
  await db
    .insert(categories)
    .values({ kind: "opportunity", name: "Employment", slug: "employment" })
    .onConflictDoNothing()
  await ensure("browser-student@example.edu", "student", "Browser Student")
  await ensure("browser-alumni@example.edu", "alumni", "Browser Alumni")
  const employer = await ensure("browser-employer@example.edu", "employer", "Browser Employer")
  await ensure("browser-counsellor@example.edu", "counsellor", "Browser Counsellor")
  await ensure("browser-admin@example.edu", "casec_admin", "Browser Admin")
  await ensure("browser-system@example.edu", "system_admin", "Browser System")
  const { ensureEmployerOrganisation } = await import("../server/services/employers")
  await ensureEmployerOrganisation(employer)
  await db
    .update(accounts)
    .set({
      faculty: "Faculty of Military Science and Interdisciplinary Studies",
      department: "Computer Science",
      level: "300",
      matricNumber: "BRW001",
    })
    .where(eq(accounts.email, "browser-student@example.edu"))
}

run()
  .then(async () => {
    await closeDb()
  })
  .catch(async (error: unknown) => {
    console.error(error)
    await closeDb()
    process.exit(1)
  })
