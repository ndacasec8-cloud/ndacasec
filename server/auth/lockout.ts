import { eq } from "drizzle-orm"
import { APIError } from "better-auth/api"
import { getDb } from "@/server/db/client"
import { loginLockouts } from "@/server/db/schema"

const MAX_FAILURES = 5
const LOCK_MINUTES = 15

const normalise = (email: string) => email.trim().toLowerCase()

export const assertNotLocked = async (email: string): Promise<void> => {
  const db = getDb()
  const [row] = await db
    .select()
    .from(loginLockouts)
    .where(eq(loginLockouts.email, normalise(email)))
  if (row?.lockedUntil && row.lockedUntil.getTime() > Date.now()) {
    throw new APIError("TOO_MANY_REQUESTS", {
      message: "Account is temporarily locked after repeated failed sign-in attempts.",
    })
  }
}

export const recordLoginFailure = async (email: string): Promise<void> => {
  const db = getDb()
  const key = normalise(email)
  const [row] = await db.select().from(loginLockouts).where(eq(loginLockouts.email, key))
  const failedCount = (row?.failedCount ?? 0) + 1
  const lockedUntil =
    failedCount >= MAX_FAILURES ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null
  await db
    .insert(loginLockouts)
    .values({
      email: key,
      failedCount,
      lockedUntil,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: loginLockouts.email,
      set: { failedCount, lockedUntil, updatedAt: new Date() },
    })
}

export const clearLoginFailures = async (email: string): Promise<void> => {
  const db = getDb()
  await db.delete(loginLockouts).where(eq(loginLockouts.email, normalise(email)))
}
