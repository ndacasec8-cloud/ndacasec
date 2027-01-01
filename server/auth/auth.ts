import { betterAuth } from "better-auth"
import { drizzleAdapter } from "@better-auth/drizzle-adapter"
import { APIError, createAuthMiddleware } from "better-auth/api"
import { nextCookies } from "better-auth/next-js"
import { emailOTP } from "better-auth/plugins"
import { getAppUrl, getAuthSecret } from "@/server/config/env"
import { getDb } from "@/server/db/client"
import {
  authAccounts,
  rateLimits,
  sessions,
  users,
  verifications,
} from "@/server/db/schema"
import { otpEmail, resetPasswordEmail, verificationEmail } from "@/server/email/templates"
import { captureE2eOtp, OTP_MAX_ATTEMPTS, OTP_TTL_SECONDS } from "@/server/services/otp-store"
import { enqueueJob } from "@/server/jobs/queue"
import { validatePassword } from "@/server/auth/password-policy"
import {
  assertNotLocked,
  clearLoginFailures,
  recordLoginFailure,
} from "@/server/auth/lockout"
import { getAccountByEmail, getAccountByUserId } from "@/server/services/accounts"
import { writeAudit } from "@/server/services/audit"
import { getSetting } from "@/server/services/settings"
import { applyVerificationAfterEmail } from "@/server/services/verification"

const queueAuthEmail = async (input: {
  to: string
  title: string
  body: string
  href: string
  subject: string
  text: string
  html: string
  idempotencyKey: string
}) => {
  await enqueueJob({
    jobType: "send_email",
    idempotencyKey: input.idempotencyKey,
    payload: {
      to: input.to,
      title: input.title,
      body: input.body,
      href: input.href,
      subject: input.subject,
      text: input.text,
      html: input.html,
      sensitive: true,
    },
  })
}

export const auth = betterAuth({
  secret: getAuthSecret(),
  baseURL: getAppUrl(),
  trustedOrigins: [getAppUrl()],
  // The portal's /api/otp routes add the cooldown, lockout, and audit that these endpoints lack.
  disabledPaths: [
    "/email-otp/send-verification-otp",
    "/email-otp/check-verification-otp",
    "/email-otp/verify-email",
    "/sign-in/email-otp",
    "/email-otp/request-password-reset",
    "/forget-password/email-otp",
    "/email-otp/reset-password",
    "/email-otp/request-email-change",
    "/email-otp/change-email",
    "/send-verification-email",
  ],
  database: drizzleAdapter(getDb(), {
    provider: "pg",
    schema: {
      user: users,
      session: sessions,
      account: authAccounts,
      verification: verifications,
      rateLimit: rateLimits,
    },
  }),
  advanced: {
    database: {
      generateId: "uuid",
    },
    useSecureCookies: getAppUrl().startsWith("https://"),
  },
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 10,
    maxPasswordLength: 128,
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 3600,
    sendResetPassword: async ({ user, url, token }) => {
      const template = await resetPasswordEmail(url)
      await queueAuthEmail({
        to: user.email,
        title: "Reset your password",
        body: "Use the link in this email to choose a new password.",
        href: url,
        subject: template.subject,
        text: template.text,
        html: template.html,
        idempotencyKey: `email:password_reset:${user.id}:${token}`,
      })
    },
  },
  emailVerification: {
    sendOnSignUp: false,
    sendOnSignIn: false,
    autoSignInAfterVerification: true,
    expiresIn: 3600,
    afterEmailVerification: async (user) => {
      const account = await getAccountByUserId(user.id)
      if (account && account.status === "unverified") {
        await applyVerificationAfterEmail(account)
        await writeAudit({
          actorAccountId: account.id,
          actorUserId: user.id,
          action: "auth.email_verified",
          entityType: "account",
          entityId: account.id,
        })
      }
    },
    sendVerificationEmail: async ({ user, url, token }) => {
      const template = await verificationEmail(url)
      await queueAuthEmail({
        to: user.email,
        title: "Verify your email",
        body: "Confirm your email address to continue.",
        href: url,
        subject: template.subject,
        text: template.text,
        html: template.html,
        idempotencyKey: `email:verify:${user.id}:${token}`,
      })
    },
  },
  session: {
    expiresIn: 60 * 60 * 12,
    updateAge: 60 * 15,
    additionalFields: {},
  },
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 30,
    customRules: {
      "/sign-in/email": { window: 60, max: 8 },
      "/request-password-reset": { window: 60, max: 5 },
      "/reset-password": { window: 60, max: 5 },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-in/email") {
        const email = String(ctx.body?.email ?? "")
        await assertNotLocked(email)
        const account = await getAccountByEmail(email)
        if (
          account &&
          (account.status === "suspended" ||
            account.status === "deactivated" ||
            account.status === "retired")
        ) {
          throw new APIError("FORBIDDEN", {
            message: "This account cannot sign in.",
          })
        }
      }
      if (ctx.path === "/reset-password" || ctx.path === "/change-password") {
        const password = String(ctx.body?.newPassword ?? "")
        const email = ctx.context.session?.user.email
        const result = validatePassword(password, email)
        if (!result.ok) {
          throw new APIError("BAD_REQUEST", { message: result.message })
        }
      }
    }),
    after: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-in/email") {
        const email = String(ctx.body?.email ?? "")
        const returned = ctx.context.returned
        const failed =
          returned instanceof APIError ||
          (returned &&
            typeof returned === "object" &&
            "status" in returned &&
            Number((returned as { status?: number }).status) >= 400)
        if (failed) {
          await recordLoginFailure(email)
          const failedAccount = email ? await getAccountByEmail(email) : null
          await writeAudit({
            actorAccountId: failedAccount?.id,
            actorUserId: failedAccount?.userId,
            action: "auth.sign_in_failed",
            entityType: "session",
            entityId: email,
            metadata: { email },
          })
          return
        }
        await clearLoginFailures(email)
        const session = ctx.context.newSession
        if (session?.user.id) {
          const account = await getAccountByUserId(session.user.id)
          await writeAudit({
            actorAccountId: account?.id,
            actorUserId: session.user.id,
            action: "auth.sign_in",
            entityType: "session",
            entityId: session.session.id,
          })
        }
      }
      if (ctx.path === "/sign-out") {
        const userId = ctx.context.session?.user.id
        const account = userId ? await getAccountByUserId(userId) : null
        await writeAudit({
          actorAccountId: account?.id,
          actorUserId: userId,
          action: "auth.sign_out",
          entityType: "session",
          entityId: ctx.context.session?.session.id ?? account?.id,
        })
      }
      if (ctx.path === "/change-password" || ctx.path === "/reset-password") {
        const userId =
          ctx.context.session?.user.id ??
          ctx.context.newSession?.user.id ??
          (ctx.context.returned &&
          typeof ctx.context.returned === "object" &&
          "user" in ctx.context.returned
            ? String((ctx.context.returned as { user?: { id?: string } }).user?.id ?? "")
            : "")
        const account = userId ? await getAccountByUserId(userId) : null
        await writeAudit({
          actorAccountId: account?.id,
          actorUserId: userId || undefined,
          action: ctx.path === "/change-password" ? "auth.password_change" : "auth.password_reset",
          entityType: "user",
          entityId: account?.id ?? (userId || undefined),
        })
      }
      if (ctx.path.startsWith("/verify-email")) {
        const userId =
          ctx.context.newSession?.user.id ??
          (ctx.context.returned &&
          typeof ctx.context.returned === "object" &&
          "user" in ctx.context.returned
            ? String((ctx.context.returned as { user?: { id?: string } }).user?.id ?? "")
            : "")
        if (userId) {
          const account = await getAccountByUserId(userId)
          if (account && account.status === "unverified") {
            await applyVerificationAfterEmail(account)
            await writeAudit({
              actorAccountId: account.id,
              actorUserId: userId,
              action: "auth.email_verified",
              entityType: "account",
              entityId: account.id,
            })
          }
        }
      }
    }),
  },
  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: OTP_TTL_SECONDS,
      allowedAttempts: OTP_MAX_ATTEMPTS,
      storeOTP: "hashed",
      disableSignUp: true,
      overrideDefaultEmailVerification: true,
      sendVerificationOTP: async ({ email, otp }) => {
        const template = await otpEmail(otp)
        await queueAuthEmail({
          to: email,
          title: "Your verification code",
          body: `Your verification code is ${otp}. It expires in 10 minutes.`,
          href: `${getAppUrl()}/verify-email`,
          subject: template.subject,
          text: template.text,
          html: template.html,
          idempotencyKey: `email:otp:${email}:${crypto.randomUUID()}`,
        })
        await captureE2eOtp(email, otp)
      },
    }),
    nextCookies(),
  ],
})

export const applySessionLifetimeFromSettings = async () => {
  const idle = Number(await getSetting("sessionIdleMinutes"))
  const absoluteHours = Number(await getSetting("sessionAbsoluteHours"))
  return { idleMinutes: idle, absoluteHours }
}
