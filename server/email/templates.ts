import { getAppUrl } from "@/server/config/env"
import { getPublishedDocument } from "@/server/services/overlay"

const absoluteAsset = (src: string) =>
  src.startsWith("http") ? src : `${getAppUrl().replace(/\/$/, "")}${src.startsWith("/") ? src : `/${src}`}`

const wrap = async (title: string, body: string, href?: string) => {
  const document = await getPublishedDocument()
  const link = href ? `<p><a href="${href}">Open the portal</a></p>` : ""
  const logoSrc = document.identity.logoSrc || document.email.logoSrc
  const logo =
    logoSrc && !logoSrc.endsWith("/images/hero-bg.jpg")
      ? `<p><img src="${absoluteAsset(logoSrc)}" alt="${document.identity.logoAlt}" height="48" style="height:48px;width:auto;max-width:180px" /></p>`
      : ""
  return {
    subject: `${document.email.senderName}: ${title}`,
    text: `${title}\n\n${body}\n\n${document.email.footer}\n${document.email.supportEmail}`,
    html: `${logo}<p><strong>${title}</strong></p><p>${body}</p>${link}<p>${document.email.footer}</p><p>${document.email.supportEmail}</p>`,
  }
}

export const verificationEmail = (url: string) =>
  wrap(
    "Verify your email",
    "Confirm your email address to continue. This link expires and can be used once.",
    url,
  )

export const otpEmail = (code: string) =>
  wrap(
    "Your verification code",
    `Your verification code is ${code}. It expires in 10 minutes and can be used once.`,
  )

export const resetPasswordEmail = (url: string) =>
  wrap(
    "Reset your password",
    "Use this link to choose a new password. If you did not ask for a reset, ignore this message.",
    url,
  )

export const genericNoticeEmail = (title: string, body: string, href?: string) =>
  wrap(title, body, href)
