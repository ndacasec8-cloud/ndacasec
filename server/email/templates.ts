import { schoolConfig } from "@/school/school.config"

const wrap = (title: string, body: string, href?: string) => {
  const link = href
    ? `<p><a href="${href}">Open the portal</a></p>`
    : ""
  return {
    subject: `${schoolConfig.email.senderName}: ${title}`,
    text: `${title}\n\n${body}\n\n${schoolConfig.email.footer}\n${schoolConfig.supportEmail}`,
    html: `<p><strong>${title}</strong></p><p>${body}</p>${link}<p>${schoolConfig.email.footer}</p><p>${schoolConfig.supportEmail}</p>`,
  }
}

export const verificationEmail = (url: string) =>
  wrap(
    "Verify your email",
    "Confirm your email address to continue. This link expires and can be used once.",
    url,
  )

export const resetPasswordEmail = (url: string) =>
  wrap(
    "Reset your password",
    "Use this link to choose a new password. If you did not ask for a reset, ignore this message.",
    url,
  )

export const genericNoticeEmail = (title: string, body: string, href?: string) =>
  wrap(title, body, href)
