import { eq } from "drizzle-orm"
import { getDb } from "@/server/db/client"
import { emailTemplateOverrides } from "@/server/db/schema"
import { writeAudit } from "@/server/services/audit"
import type { PortalAccount } from "@/server/services/accounts"
import { isCentreAdmin } from "@/server/auth/roles"

const CONFIDENTIAL_PATTERNS = [/reset token/i, /session token/i, /case[- ]note/i]
const hasConfidentialCopy = (text: string) => CONFIDENTIAL_PATTERNS.some((pattern) => pattern.test(text))

export const EMAIL_TEMPLATE_IDS = ["verification", "otp", "reset", "generic"] as const
export type EmailTemplateId = (typeof EMAIL_TEMPLATE_IDS)[number]

export const DEFAULT_EMAIL_TEMPLATES: Record<
  EmailTemplateId,
  { name: string; usedFor: string; subject: string; body: string; placeholders: string[] }
> = {
  verification: {
    name: "Verify your email",
    usedFor: "Account verification links",
    subject: "Verify your email",
    body: "Confirm your email address to continue. This link expires and can be used once.",
    placeholders: ["url", "senderName", "supportEmail"],
  },
  otp: {
    name: "Your verification code",
    usedFor: "One-time sign-in and signup codes",
    subject: "Your verification code",
    body: "Your verification code is {{code}}. It expires in 10 minutes and can be used once.",
    placeholders: ["code", "senderName", "supportEmail"],
  },
  reset: {
    name: "Reset your password",
    usedFor: "Password reset links",
    subject: "Reset your password",
    body: "Use this link to choose a new password. If you did not ask for a reset, ignore this message.",
    placeholders: ["url", "senderName", "supportEmail"],
  },
  generic: {
    name: "Portal notice",
    usedFor: "Application, interview, counselling, and other portal events",
    subject: "{{title}}",
    body: "{{body}}",
    placeholders: ["title", "body", "href", "senderName", "supportEmail"],
  },
}

const ALLOWED_PLACEHOLDERS = new Set([
  "url",
  "code",
  "title",
  "body",
  "href",
  "senderName",
  "supportEmail",
  "footer",
])

const assertTemplateId = (id: string): EmailTemplateId => {
  if (!(EMAIL_TEMPLATE_IDS as readonly string[]).includes(id)) {
    throw new Error("Email template not found")
  }
  return id as EmailTemplateId
}

const assertSafePlaceholders = (text: string) => {
  const matches = text.matchAll(/\{\{\s*([a-zA-Z]+)\s*\}\}/g)
  for (const match of matches) {
    if (!ALLOWED_PLACEHOLDERS.has(match[1])) {
      throw new Error(`Unknown placeholder {{${match[1]}}} is not allowed`)
    }
  }
}

export const getEmailTemplateCopy = async (id: EmailTemplateId) => {
  const defaults = DEFAULT_EMAIL_TEMPLATES[id]
  const db = getDb()
  const [override] = await db.select().from(emailTemplateOverrides).where(eq(emailTemplateOverrides.id, id))
  return {
    id,
    name: defaults.name,
    usedFor: defaults.usedFor,
    placeholders: defaults.placeholders,
    subject: override?.subject ?? defaults.subject,
    body: override?.body ?? defaults.body,
    isCustom: Boolean(override),
  }
}

export const listEmailTemplates = async () =>
  Promise.all(EMAIL_TEMPLATE_IDS.map((id) => getEmailTemplateCopy(id)))

export const saveEmailTemplate = async (input: {
  actor: PortalAccount
  id: string
  subject: string
  body: string
}) => {
  if (!isCentreAdmin(input.actor.role)) throw new Error("Email template not found")
  const id = assertTemplateId(input.id)
  const subject = input.subject.trim()
  const body = input.body.trim()
  if (!subject || !body) throw new Error("Template subject and body are required")
  if (subject.length > 200 || body.length > 4000) throw new Error("Template text is outside the allowed limit")
  assertSafePlaceholders(`${subject}\n${body}`)
  if (hasConfidentialCopy(`${subject} ${body}`)) {
    throw new Error("Notification copy contains confidential details")
  }
  if (id === "otp" && !body.includes("{{code}}")) {
    throw new Error("The verification code template must include {{code}}")
  }
  if ((id === "verification" || id === "reset") && !body.includes("{{url}}") && !subject.includes("{{url}}")) {
    throw new Error("This template must include {{url}}")
  }
  const db = getDb()
  await db
    .insert(emailTemplateOverrides)
    .values({
      id,
      subject,
      body,
      updatedBy: input.actor.id,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: emailTemplateOverrides.id,
      set: {
        subject,
        body,
        updatedBy: input.actor.id,
        updatedAt: new Date(),
      },
    })
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "notifications.template_updated",
    entityType: "email_template",
    entityId: id,
    newValue: { subject },
  })
  return getEmailTemplateCopy(id)
}

export const resetEmailTemplate = async (input: { actor: PortalAccount; id: string }) => {
  if (!isCentreAdmin(input.actor.role)) throw new Error("Email template not found")
  const id = assertTemplateId(input.id)
  const db = getDb()
  await db.delete(emailTemplateOverrides).where(eq(emailTemplateOverrides.id, id))
  await writeAudit({
    actorAccountId: input.actor.id,
    actorUserId: input.actor.userId,
    action: "notifications.template_reset",
    entityType: "email_template",
    entityId: id,
  })
  return getEmailTemplateCopy(id)
}
