import { NextResponse } from "next/server"
import { AuthError } from "@/server/auth/session"
import { getTrustedOrigins } from "@/server/config/env"
import { log } from "@/server/log"

export const jsonError = (message: string, status: number) =>
  NextResponse.json({ error: message }, { status })

export const handleRouteError = (error: unknown) => {
  if (error instanceof AuthError) {
    return jsonError(error.message, error.status)
  }
  const message = error instanceof Error ? error.message : "Request failed"
  if (
    message === "Document not found" ||
    message === "Account not found" ||
    message === "Profile picture must be 5 MB or smaller" ||
    message === "Use a JPEG, PNG, WebP, or HEIC picture" ||
    message === "The picture could not be processed" ||
    message === "Each image must be 5 MB or smaller" ||
    message === "Use a JPEG, PNG, WebP, or HEIC image" ||
    message === "An event can have at most 3 images" ||
    message === "Event not found" ||
    message === "Profile not found" ||
    message === "Opportunity not found" ||
    message === "Organisation not found" ||
    message === "Invitation not found" ||
    message === "Verification case not found" ||
    message === "Application not found" ||
    message === "Interview not found" ||
    message === "Booking not found" ||
    message === "CV not found" ||
    message === "Clinic case not found" ||
    message === "Follow-up not found" ||
    message === "Case notes are not available" ||
    message === "At-risk flags are not available" ||
    message === "Clinic review is not available" ||
    message === "SIWES record not found" ||
    message === "Season not found" ||
    message === "Directory not found" ||
    message === "Connection not found" ||
    message === "Mentoring request not found" ||
    message === "Outcome survey not found" ||
    message === "Readiness score not found" ||
    message === "Content not found" ||
    message === "Resource not found" ||
    message === "Enquiry not found" ||
    message === "Delivery log not found" ||
    message === "Email template not found" ||
    message === "Notification event not found" ||
    message === "Announcement not found" ||
    message === "Page not found" ||
    message === "Story not found" ||
    message === "Resource file not found" ||
    message === "Dashboard not found" ||
    message === "Report not found" ||
    message === "Backup not found" ||
    message === "Monitoring not found" ||
    message === "Privacy request not found" ||
    message === "Import not found" ||
    message === "Overlay not found" ||
    message === "Module is turned off"
  ) {
    return jsonError(message, message === "Module is turned off" ? 404 : 404)
  }
  if (
    message.includes("invalid") ||
    message.includes("Invalid") ||
    message.includes("not allowed") ||
    message.includes("outside") ||
    message.includes("signature") ||
    message.includes("Unknown") ||
    message.includes("Unsupported") ||
    message.includes("does not match") ||
    message.includes("must keep") ||
    message.includes("required") ||
    message.includes("already exists") ||
    message.includes("cannot") ||
    message.includes("closed") ||
    message.includes("not in the school") ||
    message.includes("expired") ||
    message.includes("blocked") ||
    message.includes("ineligible") ||
    message.includes("incomplete") ||
    message.includes("duplicate") ||
    message.includes("clash") ||
    message.includes("withdraw") ||
    message.includes("exception") ||
    message.includes("already") ||
    message.includes("passed") ||
    message.includes("not open") ||
    message.includes("Complete") ||
    message.includes("missing") ||
    message.includes("final decision") ||
    message.includes("turned off") ||
    message.includes("shortlisted") ||
    message.includes("status change") ||
    message.includes("already booked") ||
    message.includes("notice period") ||
    message.includes("turned off") ||
    message.includes("season is closed") ||
    message.includes("Password") ||
    message.includes("password") ||
    message.includes("Phone") ||
    message.includes("phone") ||
    message.includes("code") ||
    message.includes("locked") ||
    message.includes("Wait 60") ||
    message.includes("classified") ||
    message.includes("Alumni") ||
    message.includes("Only approved") ||
    message.includes("publish opportunities")
  ) {
    return jsonError(message, 400)
  }
  if (message === "Database backup failed" || message === "Database backup is not configured") {
    return jsonError(message, 500)
  }
  log.error("route.error", { error: message })
  return jsonError("Request failed", 500)
}

export const assertSameOrigin = (request: Request) => {
  const origin = request.headers.get("origin")
  const referer = request.headers.get("referer")
  const allowed = getTrustedOrigins()
  if (!origin && !referer) {
    throw new AuthError("Forbidden", 403)
  }
  if (origin && !allowed.includes(origin)) {
    throw new AuthError("Forbidden", 403)
  }
  if (!origin && referer && !allowed.some((item) => referer === item || referer.startsWith(`${item}/`))) {
    throw new AuthError("Forbidden", 403)
  }
}
