import { eq } from "drizzle-orm"
import { z } from "zod"
import {
  DEFAULT_SETTINGS,
  SETTING_KEYS,
  type SettingKey,
  type SettingValue,
} from "@/server/config/settings-defaults"
import { getDb } from "@/server/db/client"
import { settings } from "@/server/db/schema"
import { writeAudit } from "@/server/services/audit"

const settingSchemas: Record<SettingKey, z.ZodType<SettingValue>> = {
  studentVerificationRequired: z.boolean(),
  opportunityApprovalMode: z.enum(["school_review", "auto_approve"]),
  publicEmployerSelfRegistration: z.boolean(),
  profileRequiredBeforeApply: z.boolean(),
  applicationWithdrawalAllowed: z.boolean(),
  deadlineExceptionEnabled: z.boolean(),
  alumniDirectoryOptIn: z.boolean(),
  mentoringEnabled: z.boolean(),
  siwesModule: z.boolean(),
  traineeSeasonsModule: z.boolean(),
  cvClinicModule: z.boolean(),
  outcomesModule: z.boolean(),
  readinessScores: z.boolean(),
  counsellingModule: z.boolean(),
  eventsModule: z.boolean(),
  resourcesModule: z.boolean(),
  alumniModule: z.boolean(),
  sessionIdleMinutes: z.number().int().min(15).max(480),
  sessionAbsoluteHours: z.number().int().min(1).max(168),
  deadlineAlertWindows: z.array(z.string()).min(1),
  documentMaxBytes: z.number().int().min(1024).max(50 * 1024 * 1024),
  imageMaxBytes: z.number().int().min(1024).max(10 * 1024 * 1024),
  alumniCounsellingEnabled: z.boolean(),
  employerTeamsEnabled: z.boolean(),
  guestCounsellingEnabled: z.boolean(),
  applicationDraftsEnabled: z.boolean(),
  bookingAutoConfirm: z.boolean(),
  materialIdentityReview: z.boolean(),
  counsellingNoticeHours: z.number().int().min(1).max(168),
  outcomeSurveyWindowDays: z.number().int().min(1).max(180),
  studentDocumentPack: z.array(z.string()).min(1),
  graduateDocumentPack: z.array(z.string()).min(1),
  retentionDays: z.number().int().min(30).max(36500),
  applicationStatusLabels: z.record(z.string(), z.string()),
}

export const isSettingKey = (value: string): value is SettingKey =>
  (SETTING_KEYS as readonly string[]).includes(value)

export const seedSettings = async (): Promise<void> => {
  const db = getDb()
  for (const key of SETTING_KEYS) {
    await db
      .insert(settings)
      .values({ key, value: DEFAULT_SETTINGS[key] })
      .onConflictDoNothing()
  }
}

export const getAllSettings = async (): Promise<Record<SettingKey, SettingValue>> => {
  const db = getDb()
  const rows = await db.select().from(settings)
  const merged = { ...DEFAULT_SETTINGS }
  for (const row of rows) {
    if (isSettingKey(row.key)) {
      merged[row.key] = row.value as SettingValue
    }
  }
  return merged
}

export const getSetting = async <K extends SettingKey>(
  key: K,
): Promise<(typeof DEFAULT_SETTINGS)[K]> => {
  const all = await getAllSettings()
  return all[key] as (typeof DEFAULT_SETTINGS)[K]
}

export const updateSetting = async (input: {
  key: string
  value: unknown
  actorAccountId: string
  actorUserId: string
}): Promise<SettingValue> => {
  if (!isSettingKey(input.key)) {
    throw new Error("Unknown setting")
  }
  const parsed = settingSchemas[input.key].safeParse(input.value)
  if (!parsed.success) {
    throw new Error("Setting value is invalid")
  }
  const db = getDb()
  const existing = await db.select().from(settings).where(eq(settings.key, input.key))
  const previous = existing[0]?.value ?? DEFAULT_SETTINGS[input.key]
  await db
    .insert(settings)
    .values({
      key: input.key,
      value: parsed.data,
      updatedBy: input.actorAccountId,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: settings.key,
      set: {
        value: parsed.data,
        updatedBy: input.actorAccountId,
        updatedAt: new Date(),
      },
    })
  await writeAudit({
    actorAccountId: input.actorAccountId,
    actorUserId: input.actorUserId,
    action: "settings.update",
    entityType: "setting",
    entityId: input.key,
    previousValue: previous,
    newValue: parsed.data,
  })
  return parsed.data
}
