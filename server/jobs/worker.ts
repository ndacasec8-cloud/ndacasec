import { handleJob } from "@/server/jobs/handlers"
import { claimDueJobs, completeJob, failJob } from "@/server/jobs/queue"
import { log } from "@/server/log"

export const processDueJobs = async (limit = 10): Promise<number> => {
  const jobs = await claimDueJobs(limit)
  for (const job of jobs) {
    try {
      await handleJob(job.jobType, job.payload as Record<string, unknown>)
      await completeJob(job.id)
    } catch (error) {
      const message = error instanceof Error ? error.message : "Job failed"
      log.error("job.failed", { jobId: job.id, jobType: job.jobType, error: message })
      await failJob(job.id, message, job.attemptCount)
    }
  }
  return jobs.length
}

export const runWorkerLoop = async (intervalMs = 2000): Promise<never> => {
  log.info("worker.started")
  for (;;) {
    try {
      await processDueJobs()
    } catch (error) {
      const message = error instanceof Error ? error.message : "Worker loop error"
      log.error("worker.loop_error", { error: message })
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs))
  }
}
