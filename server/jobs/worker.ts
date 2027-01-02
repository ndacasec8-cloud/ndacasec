import { handleJob } from "@/server/jobs/handlers"
import { nextWorkerDelay, workerErrorFields } from "@/server/jobs/backoff"
import { claimDueJobs, completeJob, failJob, type JobPayload } from "@/server/jobs/queue"
import { enqueueDailyJobs } from "@/server/jobs/schedule"
import { log } from "@/server/log"

export const processDueJobs = async (limit = 10): Promise<number> => {
  const jobs = await claimDueJobs(limit)
  for (const job of jobs) {
    try {
      const payload = (job.payload ?? {}) as JobPayload
      await handleJob(job.jobType, payload)
      const skipReason = typeof payload.skipReason === "string" ? payload.skipReason : null
      await completeJob(job.id, skipReason)
      if (skipReason) {
        log.info("job.skipped", { jobId: job.id, jobType: job.jobType, reason: skipReason })
      }
      if (job.jobType === "send_email") {
        log.info("email.sent", { jobId: job.id, template: "generic_notice" })
      }
    } catch (error) {
      const fields = workerErrorFields(error)
      log.error("job.failed", { jobId: job.id, jobType: job.jobType, ...fields })
      if (job.jobType === "send_email") {
        log.error("email.failed", { jobId: job.id, template: "generic_notice", ...fields })
      }
      await failJob(job.id, fields.error, job.attemptCount)
    }
  }
  return jobs.length
}

export const runWorkerLoop = async (intervalMs = 2000): Promise<never> => {
  log.info("worker.started")
  let delayMs = intervalMs
  for (;;) {
    try {
      await enqueueDailyJobs()
      await processDueJobs()
      delayMs = nextWorkerDelay({ failed: false, currentDelayMs: delayMs, baseDelayMs: intervalMs })
    } catch (error) {
      log.error("worker.loop_error", workerErrorFields(error))
      delayMs = nextWorkerDelay({ failed: true, currentDelayMs: delayMs, baseDelayMs: intervalMs })
    }
    await new Promise((resolve) => setTimeout(resolve, delayMs))
  }
}
