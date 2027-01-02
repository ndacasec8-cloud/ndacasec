import { eq, sql } from "drizzle-orm"
import { auth } from "@/server/auth/auth"
import { getDb } from "@/server/db/client"
import { emailOtpDispatches, users } from "@/server/db/schema"
import { writeAudit } from "@/server/services/audit"
import { getAccountByEmail } from "@/server/services/accounts"
import { homeForAccount } from "@/server/services/onboarding"
import {
  OTP_COOLDOWN_MS,
  OTP_LOCK_MS,
  OTP_MAX_ATTEMPTS,
  readE2eOtp,
} from "@/server/services/otp-store"

export { readE2eOtp }

const normaliseEmail = (email: string) => email.trim().toLowerCase()

const dispatchRow = async (email: string) => {
  const db = getDb()
  const [row] = await db
    .select()
    .from(emailOtpDispatches)
    .where(eq(emailOtpDispatches.email, email))
  return row ?? null
}

export const assertOtpSendAllowed = async (email: string) => {
  const row = await dispatchRow(normaliseEmail(email))
  if (row?.lockedUntil && row.lockedUntil.getTime() > Date.now()) {
    throw new Error("Verification is locked. Try again later.")
  }
  if (row && Date.now() - row.lastSentAt.getTime() < OTP_COOLDOWN_MS) {
    throw new Error("Wait 60 seconds before requesting another code")
  }
}

export const recordOtpSend = async (email: string) => {
  const db = getDb()
  const normalised = normaliseEmail(email)
  await db
    .insert(emailOtpDispatches)
    .values({ email: normalised, lastSentAt: new Date(), lockedUntil: null, failedCount: 0 })
    .onConflictDoUpdate({
      target: emailOtpDispatches.email,
      set: { lastSentAt: new Date(), failedCount: 0, updatedAt: new Date() },
    })
}

export const lockOtp = async (email: string) => {
  const db = getDb()
  const normalised = normaliseEmail(email)
  const lockedUntil = new Date(Date.now() + OTP_LOCK_MS)
  await db
    .insert(emailOtpDispatches)
    .values({ email: normalised, lastSentAt: new Date(), lockedUntil, failedCount: 5 })
    .onConflictDoUpdate({
      target: emailOtpDispatches.email,
      set: { lockedUntil, failedCount: 5, updatedAt: new Date() },
    })
}

const recordOtpFailure = async (email: string) => {
  const db = getDb()
  const normalised = normaliseEmail(email)
  const [row] = await db
    .insert(emailOtpDispatches)
    .values({ email: normalised, lastSentAt: new Date(), failedCount: 1 })
    .onConflictDoUpdate({
      target: emailOtpDispatches.email,
      set: {
        failedCount: sql`${emailOtpDispatches.failedCount} + 1`,
        updatedAt: new Date(),
      },
    })
    .returning({ failedCount: emailOtpDispatches.failedCount })
  if ((row?.failedCount ?? 0) < OTP_MAX_ATTEMPTS) return false
  await lockOtp(normalised)
  return true
}

export const sendSignupOtp = async (email: string) => {
  const normalised = normaliseEmail(email)
  await assertOtpSendAllowed(normalised)
  await auth.api.sendVerificationOTP({
    body: { email: normalised, type: "email-verification" },
  })
  await recordOtpSend(normalised)
  const account = await getAccountByEmail(normalised)
  await writeAudit({
    actorAccountId: account?.id,
    actorUserId: account?.userId,
    action: "auth.otp_sent",
    entityType: "account",
    entityId: account?.id ?? normalised,
  })
}

export const resendSignupOtp = async (email: string) => {
  const normalised = normaliseEmail(email)
  const db = getDb()
  const [user] = await db.select().from(users).where(eq(users.email, normalised))
  if (!user || user.emailVerified) {
    return { ok: true as const }
  }
  await sendSignupOtp(normalised)
  return { ok: true as const }
}

export const verifySignupOtp = async (input: {
  email: string
  otp: string
  headers: Headers
}) => {
  const email = normaliseEmail(input.email)
  const otp = input.otp.trim()
  if (!/^\d{6}$/.test(otp)) {
    throw new Error("Enter the 6-digit verification code")
  }
  const row = await dispatchRow(email)
  if (row?.lockedUntil && row.lockedUntil.getTime() > Date.now()) {
    throw new Error("Verification is locked. Try again later.")
  }
  try {
    const response = await auth.api.verifyEmailOTP({
      body: { email, otp },
      headers: input.headers,
      asResponse: true,
    })
    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as { message?: string; code?: string }
      const message = body.message ?? "Verification code is invalid"
      const locked = await recordOtpFailure(email)
      const account = await getAccountByEmail(email)
      await writeAudit({
        actorAccountId: account?.id,
        actorUserId: account?.userId,
        missingActor: "no_account",
        action: locked ? "auth.otp_locked" : "auth.otp_failed",
        entityType: "account",
        entityId: email,
      })
      if (locked || message.toLowerCase().includes("too many") || body.code === "TOO_MANY_ATTEMPTS") {
        await lockOtp(email)
        throw new Error("Too many incorrect codes. Verification is locked for 15 minutes.")
      }
      throw new Error(message.includes("expired") ? "Verification code has expired" : "Verification code is invalid")
    }
    const account = await getAccountByEmail(email)
    await writeAudit({
      actorAccountId: account?.id,
      actorUserId: account?.userId,
      action: "auth.otp_verified",
      entityType: "account",
      entityId: account?.id ?? email,
    })
    if (account) {
      const { claimGuestBookings } = await import("@/server/services/counselling")
      await claimGuestBookings(account)
    }
    const home = account ? await homeForAccount(account) : "/login"
    return { response, home }
  } catch (error) {
    if (error instanceof Error && (error.message.includes("locked") || error.message.includes("invalid") || error.message.includes("expired") || error.message.includes("6-digit"))) {
      throw error
    }
    const message = error instanceof Error ? error.message : "Verification code is invalid"
    if (message.toLowerCase().includes("too many")) {
      await lockOtp(email)
      throw new Error("Too many incorrect codes. Verification is locked for 15 minutes.")
    }
    throw new Error("Verification code is invalid")
  }
}
