import { getEmailTransport } from "@/server/email"
import { genericNoticeEmail } from "@/server/email/templates"
import type { JobPayload } from "@/server/jobs/queue"

export const handleJob = async (jobType: string, payload: JobPayload): Promise<void> => {
  if (jobType === "expire_opportunities") {
    const { expireOpportunities } = await import("@/server/services/opportunities")
    await expireOpportunities()
    return
  }
  if (jobType === "deadline_alert") {
    const { deliverDeadlineAlert } = await import("@/server/services/saved-jobs")
    await deliverDeadlineAlert({
      accountId: String(payload.accountId ?? ""),
      opportunityId: String(payload.opportunityId ?? ""),
      window: String(payload.window ?? ""),
    })
    return
  }
  if (jobType === "counselling_reminder") {
    const { deliverCounsellingReminder } = await import("@/server/services/counselling")
    const result = await deliverCounsellingReminder({
      bookingId: String(payload.bookingId ?? ""),
      accountId: String(payload.accountId ?? ""),
    })
    if (!result.sent && result.reason) {
      payload.skipReason = result.reason
    }
    return
  }
  if (jobType === "process_event_image") {
    const { processEventImage } = await import("@/server/services/media-images")
    await processEventImage(String(payload.imageId ?? ""))
    return
  }
  if (jobType === "process_opportunity_image") {
    const { processOpportunityImage } = await import("@/server/services/media-images")
    await processOpportunityImage(String(payload.opportunityId ?? ""))
    return
  }
  if (jobType === "process_avatar") {
    const { processAvatar } = await import("@/server/services/avatars")
    await processAvatar(String(payload.accountId ?? ""))
    return
  }
  if (jobType === "mentoring_reminder") {
    const { deliverMentoringReminder } = await import("@/server/services/alumni-campus")
    await deliverMentoringReminder(String(payload.requestId ?? ""))
    return
  }
  if (jobType === "open_outcome_surveys") {
    const { openDueOutcomeSurveys } = await import("@/server/services/alumni-campus")
    await openDueOutcomeSurveys()
    return
  }
  if (jobType === "scan_at_risk") {
    const { raiseAutomaticAtRisk } = await import("@/server/services/case-notes")
    await raiseAutomaticAtRisk()
    return
  }
  if (jobType === "scan_deadline_alerts") {
    const { scanDeadlineAlerts } = await import("@/server/services/saved-jobs")
    await scanDeadlineAlerts()
    return
  }
  if (jobType === "dispose_expired_records") {
    const { disposeExpiredRecords } = await import("@/server/services/retention")
    await disposeExpiredRecords()
    return
  }
  if (jobType === "database_backup") {
    const { runDatabaseBackup } = await import("@/server/services/backups")
    await runDatabaseBackup({})
    return
  }
  if (jobType !== "send_email") {
    throw new Error(`Unknown job type ${jobType}`)
  }
  const to = String(payload.to ?? "")
  const title = String(payload.title ?? "")
  const body = String(payload.body ?? "")
  const href = payload.href ? String(payload.href) : undefined
  if (!to || !title) {
    throw new Error("Email job payload is incomplete")
  }
  const template = await genericNoticeEmail(title, body, href)
  if (payload.subject) {
    template.subject = String(payload.subject)
  }
  if (payload.text) {
    template.text = String(payload.text)
  }
  if (payload.html) {
    template.html = String(payload.html)
  }
  await getEmailTransport().send({
    to,
    subject: template.subject,
    text: template.text,
    html: template.html,
  })
}
