import { eq } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import { e2eOtpCaptures } from "@/server/db/schema"
import { isE2eEmail } from "@/server/e2e/selection"

export const OTP_TTL_SECONDS = 10 * 60
export const OTP_COOLDOWN_MS = 60_000
export const OTP_LOCK_MS = 15 * 60_000
export const OTP_MAX_ATTEMPTS = 5

const normaliseEmail = (email: string) => email.trim().toLowerCase()

export const captureE2eOtp = async (email: string, code: string) => {
  if (!isE2eEmail(email)) return
  const db = getDb()
  const expiresAt = new Date(Date.now() + OTP_TTL_SECONDS * 1000)
  await db
    .insert(e2eOtpCaptures)
    .values({ email: normaliseEmail(email), code, expiresAt })
    .onConflictDoUpdate({
      target: e2eOtpCaptures.email,
      set: { code, expiresAt, createdAt: new Date() },
    })
}

export const readE2eOtp = async (email: string) => {
  if (!isE2eEmail(email)) {
    throw new Error("OTP helper is limited to e2e accounts")
  }
  const db = getDb()
  const [row] = await db
    .select()
    .from(e2eOtpCaptures)
    .where(eq(e2eOtpCaptures.email, normaliseEmail(email)))
  if (!row || row.expiresAt.getTime() <= Date.now()) {
    throw new Error("OTP is not available")
  }
  return row.code
}
