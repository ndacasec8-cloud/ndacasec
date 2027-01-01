import { sql } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import { seedRolePermissions } from "@/server/services/accounts"
import { seedSettings } from "@/server/services/settings"

export const resetKernelTables = async () => {
  const db = getDb()
  await db.execute(sql`
    TRUNCATE TABLE
      password_setup_tokens,
      privacy_requests,
      status_labels,
      brand_assets,
      overlay_versions,
      overlay_config,
      announcements,
      content_pages,
      resources,
      events,
      readiness_scores,
      outcome_surveys,
      mentoring_reports,
      mentoring_requests,
      directory_entries,
      trainee_season_employers,
      trainee_seasons,
      siwes_evaluations,
      siwes_midpoints,
      siwes_log_entries,
      siwes_placements,
      cv_clinic_events,
      cv_clinic_cases,
      cvs,
      at_risk_flags,
      follow_up_tasks,
      case_notes,
      bookings,
      availability_slots,
      notification_preferences,
      recommendations,
      saved_opportunities,
      deadline_exceptions,
      interviews,
      application_events,
      application_answers,
      applications,
      opportunity_questions,
      opportunities,
      organisation_documents,
      profile_documents,
      student_profiles,
      alumni_profiles,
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
