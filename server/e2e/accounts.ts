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

export const createE2eAccounts = async (runId: string, roles: readonly Role[] = ROLES): Promise<E2eAccountRecord[]> => {
  const db = getDb()
  const created: E2eAccountRecord[] = []
  for (const role of roles) {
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
          phone: "+2348031234567",
          industry: "ICT",
          address: "Abuja",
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
        faculty: role === "student" ? "Faculty of Military Science and Interdisciplinary Studies" : null,
        department: role === "student" ? "Computer Science" : null,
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

const PLACEHOLDER_ID = "00000000-0000-4000-8000-000000000000"

const uuidList = (ids: string[]) =>
  sql.join((ids.length > 0 ? ids : [PLACEHOLDER_ID]).map((id) => sql`${id}::uuid`), sql`, `)

export const cleanupE2eAccounts = async (): Promise<{ accounts: number; organisations: number }> => {
  const db = getDb()
  const allAccounts = await db.select().from(accounts)
  const e2eAccounts = allAccounts.filter((row) => isE2eAccount(row))
  const accountIds = e2eAccounts.map((row) => row.id)
  const emails = e2eAccounts.map((row) => row.email)
  const allOrganisations = await db.select().from(organisations)
  const e2eOrganisations = allOrganisations.filter((row) => isE2eOrganisation(row))
  const organisationIds = e2eOrganisations.map((row) => row.id)
  const owned =
    accountIds.length > 0
      ? await db.select().from(documents).where(inArray(documents.ownerAccountId, accountIds))
      : []
  const documentIds = owned.map((row) => row.id)
  const accountsSql = uuidList(accountIds)
  const organisationsSql = uuidList(organisationIds)
  const documentsSql = uuidList(documentIds)

  const store = getObjectStore()
  for (const document of owned) {
    await store.delete(document.objectKey)
  }

  const foreignApplications = await db.execute(sql`
    SELECT count(*)::int AS count
    FROM applications
    WHERE applicant_account_id NOT IN (${accountsSql})
      AND opportunity_id IN (
        SELECT id FROM opportunities
        WHERE created_by IN (${accountsSql})
           OR organisation_id IN (${organisationsSql})
      )
  `)
  const foreignBookings = await db.execute(sql`
    SELECT count(*)::int AS count
    FROM bookings
    WHERE requester_account_id IS NOT NULL
      AND requester_account_id NOT IN (${accountsSql})
      AND slot_id IN (SELECT id FROM availability_slots WHERE provider_account_id IN (${accountsSql}))
  `)
  const foreignCount = (result: unknown) => {
    const rows = Array.isArray(result) ? result : ((result as { rows?: { count: number }[] }).rows ?? [])
    return Number((rows[0] as { count?: number } | undefined)?.count ?? 0)
  }
  const foreignNotes = await db.execute(sql`
    SELECT count(*)::int AS count FROM case_notes
    WHERE author_account_id IN (${accountsSql}) AND subject_account_id NOT IN (${accountsSql})
  `)
  const foreignSaved = await db.execute(sql`
    SELECT count(*)::int AS count FROM saved_opportunities
    WHERE account_id NOT IN (${accountsSql})
      AND opportunity_id IN (
        SELECT id FROM opportunities
        WHERE created_by IN (${accountsSql}) OR organisation_id IN (${organisationsSql})
      )
  `)
  const foreignRecommendations = await db.execute(sql`
    SELECT count(*)::int AS count FROM recommendations
    WHERE account_id NOT IN (${accountsSql})
      AND opportunity_id IN (
        SELECT id FROM opportunities
        WHERE created_by IN (${accountsSql}) OR organisation_id IN (${organisationsSql})
      )
  `)
  const foreignInterviews = await db.execute(sql`
    SELECT count(*)::int AS count FROM interviews
    WHERE created_by IN (${accountsSql})
      AND application_id NOT IN (
        SELECT id FROM applications WHERE applicant_account_id IN (${accountsSql})
      )
  `)
  const foreignFollowUps = await db.execute(sql`
    SELECT count(*)::int AS count FROM follow_up_tasks
    WHERE author_account_id IN (${accountsSql}) AND subject_account_id NOT IN (${accountsSql})
  `)
  if (
    foreignCount(foreignApplications) > 0 ||
    foreignCount(foreignBookings) > 0 ||
    foreignCount(foreignNotes) > 0 ||
    foreignCount(foreignSaved) > 0 ||
    foreignCount(foreignRecommendations) > 0 ||
    foreignCount(foreignInterviews) > 0 ||
    foreignCount(foreignFollowUps) > 0
  ) {
    throw new Error("Cleanup stopped because a non-E2E account still uses E2E records")
  }

  await db.execute(sql`
    DELETE FROM application_answers
    WHERE document_id IN (${documentsSql})
       OR application_id IN (
         SELECT id FROM applications WHERE applicant_account_id IN (${accountsSql})
       )
  `)
  await db.execute(sql`
    DELETE FROM interviews
    WHERE application_id IN (
      SELECT id FROM applications WHERE applicant_account_id IN (${accountsSql})
    )
  `)
  await db.execute(sql`
    DELETE FROM application_events
    WHERE application_id IN (
      SELECT id FROM applications WHERE applicant_account_id IN (${accountsSql})
    )
  `)
  await db.execute(sql`
    DELETE FROM applications WHERE applicant_account_id IN (${accountsSql})
  `)
  await db.execute(sql`
    DELETE FROM deadline_exceptions
    WHERE granted_by IN (${accountsSql})
       OR applicant_account_id IN (${accountsSql})
  `)
  await db.execute(sql`
    DELETE FROM saved_opportunities WHERE account_id IN (${accountsSql})
  `)
  await db.execute(sql`
    DELETE FROM recommendations WHERE account_id IN (${accountsSql})
  `)
  await db.execute(sql`
    DELETE FROM opportunity_questions
    WHERE opportunity_id IN (
      SELECT id FROM opportunities
      WHERE created_by IN (${accountsSql})
         OR organisation_id IN (${organisationsSql})
    )
  `)
  await db.execute(sql`
    DELETE FROM opportunities
    WHERE created_by IN (${accountsSql})
       OR organisation_id IN (${organisationsSql})
  `)
  await db.execute(sql`
    DELETE FROM bookings WHERE requester_account_id IN (${accountsSql})
  `)
  await db.execute(sql`DELETE FROM availability_slots WHERE provider_account_id IN (${accountsSql})`)
  await db.execute(sql`
    DELETE FROM case_notes WHERE subject_account_id IN (${accountsSql})
  `)
  await db.execute(sql`
    DELETE FROM follow_up_tasks WHERE subject_account_id IN (${accountsSql})
  `)
  await db.execute(sql`
    DELETE FROM at_risk_flags WHERE subject_account_id IN (${accountsSql})
  `)
  await db.execute(sql`
    UPDATE at_risk_flags SET created_by = NULL WHERE created_by IN (${accountsSql})
  `)
  await db.execute(sql`
    DELETE FROM cv_clinic_events
    WHERE actor_account_id IN (${accountsSql})
       OR case_id IN (
         SELECT id FROM cv_clinic_cases
         WHERE account_id IN (${accountsSql})
            OR reviewer_account_id IN (${accountsSql})
            OR document_id IN (${documentsSql})
       )
  `)
  await db.execute(sql`
    DELETE FROM cv_clinic_cases
    WHERE account_id IN (${accountsSql})
       OR document_id IN (${documentsSql})
  `)
  await db.execute(sql`
    UPDATE cv_clinic_cases SET reviewer_account_id = NULL
    WHERE reviewer_account_id IN (${accountsSql})
  `)
  await db.execute(sql`DELETE FROM cvs WHERE account_id IN (${accountsSql}) OR pdf_document_id IN (${documentsSql})`)
  await db.execute(sql`
    DELETE FROM siwes_evaluations
    WHERE evaluator_account_id IN (${accountsSql})
       OR document_id IN (${documentsSql})
       OR placement_id IN (
         SELECT id FROM siwes_placements
         WHERE student_account_id IN (${accountsSql})
            OR evaluator_account_id IN (${accountsSql})
            OR organisation_id IN (${organisationsSql})
       )
  `)
  await db.execute(sql`
    DELETE FROM siwes_midpoints
    WHERE placement_id IN (
      SELECT id FROM siwes_placements
      WHERE student_account_id IN (${accountsSql})
         OR evaluator_account_id IN (${accountsSql})
         OR organisation_id IN (${organisationsSql})
    )
  `)
  await db.execute(sql`
    DELETE FROM siwes_log_entries
    WHERE placement_id IN (
      SELECT id FROM siwes_placements
      WHERE student_account_id IN (${accountsSql})
         OR evaluator_account_id IN (${accountsSql})
         OR organisation_id IN (${organisationsSql})
    )
  `)
  await db.execute(sql`
    DELETE FROM siwes_placements
    WHERE student_account_id IN (${accountsSql})
       OR request_document_id IN (${documentsSql})
       OR placement_document_id IN (${documentsSql})
       OR report_document_id IN (${documentsSql})
  `)
  await db.execute(sql`
    UPDATE siwes_placements SET evaluator_account_id = NULL
    WHERE evaluator_account_id IN (${accountsSql})
  `)
  await db.execute(sql`
    UPDATE siwes_placements SET organisation_id = NULL
    WHERE organisation_id IN (${organisationsSql})
  `)
  await db.execute(sql`
    DELETE FROM mentoring_reports
    WHERE reporter_account_id IN (${accountsSql})
       OR directory_account_id IN (${accountsSql})
       OR mentoring_request_id IN (
         SELECT id FROM mentoring_requests
         WHERE mentor_account_id IN (${accountsSql})
            OR requester_account_id IN (${accountsSql})
       )
  `)
  await db.execute(sql`
    DELETE FROM mentoring_requests
    WHERE mentor_account_id IN (${accountsSql}) OR requester_account_id IN (${accountsSql})
  `)
  await db.execute(sql`DELETE FROM directory_entries WHERE account_id IN (${accountsSql})`)
  await db.execute(sql`DELETE FROM outcome_surveys WHERE account_id IN (${accountsSql})`)
  await db.execute(sql`DELETE FROM readiness_scores WHERE account_id IN (${accountsSql})`)
  await db.execute(sql`
    DELETE FROM trainee_season_employers WHERE organisation_id IN (${organisationsSql})
  `)
  await db.execute(sql`DELETE FROM trainee_seasons WHERE created_by IN (${accountsSql})`)
  await db.execute(sql`
    DELETE FROM verification_cases
    WHERE account_id IN (${accountsSql})
       OR evidence_document_id IN (${documentsSql})
  `)
  await db.execute(sql`
    UPDATE verification_cases SET reviewed_by = NULL WHERE reviewed_by IN (${accountsSql})
  `)
  await db.execute(sql`DELETE FROM staff_invitations WHERE invited_by IN (${accountsSql})`)
  await db.execute(sql`DELETE FROM import_jobs WHERE actor_account_id IN (${accountsSql})`)
  await db.execute(sql`
    DELETE FROM privacy_requests WHERE account_id IN (${accountsSql})
  `)
  await db.execute(sql`
    UPDATE privacy_requests SET handled_by = NULL WHERE handled_by IN (${accountsSql})
  `)
  await db.execute(sql`DELETE FROM password_setup_tokens WHERE account_id IN (${accountsSql})`)
  await db.execute(sql`
    DELETE FROM profile_documents
    WHERE account_id IN (${accountsSql}) OR document_id IN (${documentsSql})
  `)
  await db.execute(sql`
    DELETE FROM organisation_documents
    WHERE organisation_id IN (${organisationsSql}) OR document_id IN (${documentsSql})
  `)
  await db.execute(sql`
    UPDATE student_profiles SET cv_document_id = NULL
    WHERE cv_document_id IN (${documentsSql})
  `)
  await db.execute(sql`
    UPDATE alumni_profiles SET cv_document_id = NULL
    WHERE cv_document_id IN (${documentsSql})
  `)
  await db.execute(sql`
    UPDATE resources SET document_id = NULL WHERE document_id IN (${documentsSql})
  `)
  await db.execute(sql`DELETE FROM resources WHERE created_by IN (${accountsSql})`)
  await db.execute(sql`DELETE FROM events WHERE created_by IN (${accountsSql})`)
  await db.execute(sql`DELETE FROM announcements WHERE created_by IN (${accountsSql})`)
  await db.execute(sql`
    UPDATE content_pages SET updated_by = NULL WHERE updated_by IN (${accountsSql})
  `)
  await db.execute(sql`DELETE FROM employer_profiles WHERE account_id IN (${accountsSql})`)
  await db.execute(sql`DELETE FROM student_profiles WHERE account_id IN (${accountsSql})`)
  await db.execute(sql`DELETE FROM alumni_profiles WHERE account_id IN (${accountsSql})`)
  await db.execute(sql`DELETE FROM notifications WHERE recipient_account_id IN (${accountsSql})`)
  await db.execute(sql`UPDATE settings SET updated_by = NULL WHERE updated_by IN (${accountsSql})`)
  await db.execute(sql`
    UPDATE overlay_config SET updated_by = NULL WHERE updated_by IN (${accountsSql})
  `)
  await db.execute(sql`
    UPDATE overlay_versions SET published_by = NULL WHERE published_by IN (${accountsSql})
  `)
  await db.execute(sql`
    UPDATE brand_assets SET updated_by = NULL WHERE updated_by IN (${accountsSql})
  `)
  await db.execute(sql`DELETE FROM documents WHERE id IN (${documentsSql})`)
  if (emails.length > 0) {
    await db.execute(sql`
      DELETE FROM login_lockouts
      WHERE email IN (${sql.join(emails.map((email) => sql`${email}`), sql`, `)})
    `)
    await db.execute(sql`
      DELETE FROM email_otp_dispatches
      WHERE email IN (${sql.join(emails.map((email) => sql`${email}`), sql`, `)})
    `)
    await db.execute(sql`
      DELETE FROM e2e_otp_captures
      WHERE email IN (${sql.join(emails.map((email) => sql`${email}`), sql`, `)})
    `)
  }
  if (accountIds.length > 0) {
    await db.update(accounts).set({ organisationId: null }).where(inArray(accounts.id, accountIds))
  }
  if (organisationIds.length > 0) {
    await db.delete(organisations).where(inArray(organisations.id, organisationIds))
  }

  const referenced = await db.execute(sql`
    SELECT DISTINCT actor_account_id AS id
    FROM audit_logs
    WHERE actor_account_id IN (${accountsSql})
    UNION
    SELECT accounts.id
    FROM accounts
    INNER JOIN audit_logs ON audit_logs.actor_user_id = accounts.user_id
    WHERE accounts.id IN (${accountsSql})
  `)
  const referencedRows = Array.isArray(referenced)
    ? referenced
    : ((referenced as { rows?: { id: string }[] }).rows ?? [])
  const retiredIds = new Set(
    referencedRows.map((row) => String((row as { id: string }).id)).filter(Boolean),
  )
  const retireAccounts = e2eAccounts.filter((row) => retiredIds.has(row.id))
  const deleteAccounts = e2eAccounts.filter((row) => !retiredIds.has(row.id))

  for (const account of retireAccounts) {
    const tombstone = `retired-${account.id}@invalid.local`
    await db.execute(sql`DELETE FROM sessions WHERE user_id = ${account.userId}::uuid`)
    await db.execute(sql`DELETE FROM auth_accounts WHERE user_id = ${account.userId}::uuid`)
    await db.execute(sql`DELETE FROM verifications WHERE identifier = ${account.email}`)
    await db
      .update(accounts)
      .set({
        status: "retired",
        fullName: "Retired account",
        email: tombstone,
        phone: null,
        matricNumber: null,
        preferences: {},
        updatedAt: new Date(),
      })
      .where(inArray(accounts.id, [account.id]))
    await db
      .update(users)
      .set({
        name: "Retired account",
        email: tombstone,
        emailVerified: false,
        updatedAt: new Date(),
      })
      .where(inArray(users.id, [account.userId]))
  }

  const deleteAccountIds = deleteAccounts.map((row) => row.id)
  const deleteUserIds = deleteAccounts.map((row) => row.userId)
  if (deleteAccountIds.length > 0) {
    await db.delete(accounts).where(inArray(accounts.id, deleteAccountIds))
  }
  if (deleteUserIds.length > 0) {
    await db.delete(users).where(inArray(users.id, deleteUserIds))
  }
  return { accounts: accountIds.length, organisations: organisationIds.length }
}
