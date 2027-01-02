import { enqueueJob } from "@/server/jobs/queue"

const DAILY_JOBS = [
  "expire_opportunities",
  "scan_deadline_alerts",
  "scan_at_risk",
  "open_outcome_surveys",
  "dispose_expired_records",
  "database_backup",
] as const

export const enqueueDailyJobs = async (now = new Date()) => {
  const day = now.toISOString().slice(0, 10)
  for (const jobType of DAILY_JOBS) {
    await enqueueJob({
      jobType,
      payload: {},
      idempotencyKey: `${jobType}:${day}`,
    })
  }
}
