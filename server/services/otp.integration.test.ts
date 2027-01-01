import { createHash } from "node:crypto"
import { eq } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"
import { POST as authRoute } from "@/app/api/auth/[...all]/route"
import { POST as setPassword } from "@/app/api/set-password/route"
import { validatePassword } from "@/server/auth/password-policy"
import { createPortalUser } from "@/server/services/accounts"
import { getMemoryTransport } from "@/server/email/memory"
import { processDueJobs } from "@/server/jobs/worker"
import { registerStudent } from "@/server/services/registration"
import { readE2eOtp, sendSignupOtp, verifySignupOtp } from "@/server/services/otp"
import { getDb } from "@/server/db/client"
import { emailOtpDispatches, notificationJobs, passwordSetupTokens, users } from "@/server/db/schema"
import { resetKernelTables } from "@/test/helpers"

const PASSWORD = "Campus#Portal9"

const latestCode = () => {
  const mail = getMemoryTransport().sent.at(-1)
  const match = mail?.text.match(/\b(\d{6})\b/)
  if (!match) throw new Error("OTP email was not sent")
  return match[1]!
}

describe("OTP verification and password policy errors", () => {
  beforeEach(async () => {
    await resetKernelTables()
    getMemoryTransport().sent.length = 0
  })

  it("hashes signup codes, verifies once, and signs the user in", async () => {
    await registerStudent({
      fullName: "Otp Student",
      email: "otp@example.edu",
      password: PASSWORD,
      privacyAccepted: true,
    })
    await processDueJobs()
    const code = latestCode()
    const verified = await verifySignupOtp({
      email: "otp@example.edu",
      otp: code,
      headers: new Headers({ origin: "http://localhost:3000" }),
    })
    expect(verified.home).toContain("complete-profile")
    const db = getDb()
    const [user] = await db.select().from(users).where(eq(users.email, "otp@example.edu"))
    expect(user?.emailVerified).toBe(true)
    await expect(
      verifySignupOtp({
        email: "otp@example.edu",
        otp: code,
        headers: new Headers({ origin: "http://localhost:3000" }),
      }),
    ).rejects.toThrow()
  })

  it("enforces resend cooldown and e2e capture only for e2e addresses", async () => {
    await registerStudent({
      fullName: "Cool Student",
      email: "cool@example.edu",
      password: PASSWORD,
      privacyAccepted: true,
    })
    await expect(sendSignupOtp("cool@example.edu")).rejects.toThrow("60 seconds")
    await expect(readE2eOtp("cool@example.edu")).rejects.toThrow("e2e")
  })

  it("locks verification after five failed attempts", async () => {
    await registerStudent({
      fullName: "Lock Student",
      email: "lock@example.edu",
      password: PASSWORD,
      privacyAccepted: true,
    })
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await expect(
        verifySignupOtp({
          email: "lock@example.edu",
          otp: "000000",
          headers: new Headers({ origin: "http://localhost:3000" }),
        }),
      ).rejects.toThrow()
    }
    const db = getDb()
    const [row] = await db
      .select()
      .from(emailOtpDispatches)
      .where(eq(emailOtpDispatches.email, "lock@example.edu"))
    expect(row?.lockedUntil).toBeTruthy()
  })

  it("scrubs the code from the queued email once it has been sent", async () => {
    await registerStudent({
      fullName: "Scrub Student",
      email: "scrub@example.edu",
      password: PASSWORD,
      privacyAccepted: true,
    })
    await processDueJobs()
    const code = latestCode()
    const jobs = await getDb().select().from(notificationJobs)
    expect(jobs.some((job) => JSON.stringify(job.payload).includes("scrub@example.edu"))).toBe(true)
    expect(JSON.stringify(jobs)).not.toContain(code)
  })

  it("keeps the library OTP endpoints closed so the cooldown and lockout cannot be bypassed", async () => {
    for (const path of [
      "email-otp/send-verification-otp",
      "email-otp/verify-email",
      "email-otp/reset-password",
      "sign-in/email-otp",
    ]) {
      const response = await authRoute(
        new Request(`http://localhost:3000/api/auth/${path}`, {
          method: "POST",
          headers: { "content-type": "application/json", origin: "http://localhost:3000" },
          body: JSON.stringify({ email: "otp@example.edu", otp: "000000", type: "sign-in" }),
        }),
      )
      expect(response.status, path).toBe(404)
    }
  })

  it("returns 400 with the policy message from set-password", async () => {
    const account = await createPortalUser({
      email: "policy@example.edu",
      password: PASSWORD,
      fullName: "Policy Student",
      role: "student",
    })
    const token = "policy-token"
    await getDb().insert(passwordSetupTokens).values({
      accountId: account.id,
      tokenHash: createHash("sha256").update(token).digest("hex"),
      expiresAt: new Date(Date.now() + 60_000),
    })
    const response = await setPassword(
      new Request("http://localhost:3000/api/set-password", {
        method: "POST",
        headers: { "content-type": "application/json", origin: "http://localhost:3000" },
        body: JSON.stringify({ token, password: "short" }),
      }),
    )
    expect(response.status).toBe(400)
    const body = (await response.json()) as { error: string }
    const policy = validatePassword("short", "policy@example.edu")
    const policyMessage = policy.ok ? "" : policy.message
    expect(body.error).toBe(policyMessage)
  })
})
