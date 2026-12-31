import { randomBytes } from "node:crypto"
import { hashPassword } from "better-auth/crypto"
import { inArray, sql } from "drizzle-orm"
import { ROLES, type Role } from "@/server/auth/roles"
import { getDb } from "@/server/db/client"
import {
  accounts,
  authAccounts,
  documents,
  employerProfiles,
  organisations,
  users,
} from "@/server/db/schema"
import { e2eEmail, isE2eAccount, isE2eOrganisation } from "@/server/e2e/selection"
import { getObjectStore } from "@/server/files"

export type E2eAccountRecord = {
  role: Role
  email: string
  password: string
}

const password = () => `E2e#${randomBytes(9).toString("base64url")}9a`

export const createE2eAccounts = async (runId: string): Promise<E2eAccountRecord[]> => {
  const db = getDb()
  const created: E2eAccountRecord[] = []
  for (const role of ROLES) {
    const email = e2eEmail(role, runId)
    const secret = password()
    const [existing] = await db.select().from(accounts).where(sql`lower(${accounts.email}) = ${email}`)
    if (existing) {
      throw new Error(`E2E account already exists for ${role}`)
    }
    const passwordHash = await hashPassword(secret)
    const [user] = await db
      .insert(users)
      .values({ name: `E2E ${role}`, email, emailVerified: true })
      .returning()
    await db.insert(authAccounts).values({
      userId: user.id,
      accountId: user.id,
      providerId: "credential",
      password: passwordHash,
    })
    let organisationId: string | null = null
    if (role === "employer") {
      const [organisation] = await db
        .insert(organisations)
        .values({
          name: `E2E Organisation ${runId}`,
          cacNumber: `E2E${runId}`.slice(0, 20).toUpperCase(),
          officialEmail: email,
          contactPerson: "E2E Employer",
          status: "incomplete",
        })
        .returning()
      organisationId = organisation.id
    }
    const [account] = await db
      .insert(accounts)
      .values({
        userId: user.id,
        role,
        status: "active",
        fullName: `E2E ${role}`,
        email,
        organisationId,
        preferences: { e2e: true, runId },
        department: role === "student" ? "Computing" : null,
        level: role === "student" ? "300" : null,
        matricNumber: role === "student" || role === "alumni" ? `E2E${runId}${role}`.slice(0, 20) : null,
        graduationYear: role === "alumni" ? 2025 : null,
      })
      .returning()
    if (organisationId) {
      await db.insert(employerProfiles).values({
        organisationId,
        accountId: account.id,
      })
    }
    created.push({ role, email, password: secret })
  }
  return created
}

export const cleanupE2eAccounts = async (): Promise<{ accounts: number; organisations: number }> => {
  const db = getDb()
  const allAccounts = await db.select().from(accounts)
  const e2eAccounts = allAccounts.filter((row) => isE2eAccount(row))
  const accountIds = e2eAccounts.map((row) => row.id)
  const userIds = e2eAccounts.map((row) => row.userId)
  const allOrganisations = await db.select().from(organisations)
  const e2eOrganisations = allOrganisations.filter((row) => isE2eOrganisation(row))
  const organisationIds = e2eOrganisations.map((row) => row.id)

  if (accountIds.length > 0) {
    const owned = await db
      .select()
      .from(documents)
      .where(inArray(documents.ownerAccountId, accountIds))
    const store = getObjectStore()
    for (const document of owned) {
      await store.delete(document.objectKey)
    }
  }

  const accountList = accountIds.length > 0 ? accountIds : ["00000000-0000-4000-8000-000000000000"]
  const organisationList =
    organisationIds.length > 0 ? organisationIds : ["00000000-0000-4000-8000-000000000000"]

  await db.execute(sql`
    DELETE FROM application_answers WHERE application_id IN (
      SELECT id FROM applications WHERE applicant_account_id IN (${sql.join(accountList.map((id) => sql`${id}::uuid`), sql`, `)})
    )
  `)
  await db.execute(sql`
    DELETE FROM interviews WHERE application_id IN (
      SELECT id FROM applications WHERE applicant_account_id IN (${sql.join(accountList.map((id) => sql`${id}::uuid`), sql`, `)})
    )
  `)
  await db.execute(sql`
    DELETE FROM application_events WHERE application_id IN (
      SELECT id FROM applications WHERE applicant_account_id IN (${sql.join(accountList.map((id) => sql`${id}::uuid`), sql`, `)})
    )
  `)
  await db.execute(sql`
    DELETE FROM applications
    WHERE applicant_account_id IN (${sql.join(accountList.map((id) => sql`${id}::uuid`), sql`, `)})
  `)
  await db.execute(sql`
    DELETE FROM opportunity_questions WHERE opportunity_id IN (
      SELECT id FROM opportunities WHERE created_by IN (${sql.join(accountList.map((id) => sql`${id}::uuid`), sql`, `)})
         OR organisation_id IN (${sql.join(organisationList.map((id) => sql`${id}::uuid`), sql`, `)})
    )
  `)
  await db.execute(sql`
    DELETE FROM opportunities
    WHERE created_by IN (${sql.join(accountList.map((id) => sql`${id}::uuid`), sql`, `)})
       OR organisation_id IN (${sql.join(organisationList.map((id) => sql`${id}::uuid`), sql`, `)})
  `)
  await db.execute(sql`
    DELETE FROM documents WHERE owner_account_id IN (${sql.join(accountList.map((id) => sql`${id}::uuid`), sql`, `)})
  `)
  await db.execute(sql`
    DELETE FROM notifications WHERE recipient_account_id IN (${sql.join(accountList.map((id) => sql`${id}::uuid`), sql`, `)})
  `)
  await db.execute(sql`
    DELETE FROM employer_profiles WHERE account_id IN (${sql.join(accountList.map((id) => sql`${id}::uuid`), sql`, `)})
  `)
  await db.execute(sql`
    DELETE FROM student_profiles WHERE account_id IN (${sql.join(accountList.map((id) => sql`${id}::uuid`), sql`, `)})
  `)
  await db.execute(sql`
    DELETE FROM alumni_profiles WHERE account_id IN (${sql.join(accountList.map((id) => sql`${id}::uuid`), sql`, `)})
  `)
  if (accountIds.length > 0) {
    await db
      .update(accounts)
      .set({ organisationId: null })
      .where(inArray(accounts.id, accountIds))
  }
  if (organisationIds.length > 0) {
    await db.execute(sql`
      DELETE FROM organisation_documents
      WHERE organisation_id IN (${sql.join(organisationList.map((id) => sql`${id}::uuid`), sql`, `)})
    `)
    await db.delete(organisations).where(inArray(organisations.id, organisationIds))
  }
  if (accountIds.length > 0) {
    await db.delete(accounts).where(inArray(accounts.id, accountIds))
  }
  if (userIds.length > 0) {
    await db.delete(users).where(inArray(users.id, userIds))
  }
  return { accounts: accountIds.length, organisations: organisationIds.length }
}
