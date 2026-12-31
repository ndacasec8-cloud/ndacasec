import { sql } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import { seedRolePermissions } from "@/server/services/accounts"
import { seedSettings } from "@/server/services/settings"

export const resetKernelTables = async () => {
  const db = getDb()
  await db.execute(sql`
    TRUNCATE TABLE
      import_jobs,
      staff_invitations,
      verification_cases,
      verification_list_rows,
      verification_lists,
      employer_profiles,
      organisations,
      notification_jobs,
      notifications,
      audit_logs,
      documents,
      role_permissions,
      categories,
      settings,
      login_lockouts,
      accounts,
      rate_limits,
      verifications,
      auth_accounts,
      sessions,
      users
    RESTART IDENTITY CASCADE
  `)
  await seedSettings()
  await seedRolePermissions()
}
