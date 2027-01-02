import { getAppUrl } from "@/server/config/env"
import { getPublishedDocument } from "@/server/services/overlay"
import {
  DEFAULT_EMAIL_TEMPLATES,
  getEmailTemplateCopy,
  type EmailTemplateId,
} from "@/server/services/notification-templates"

const absoluteAsset = (src: string) =>
  src.startsWith("http") ? src : `${getAppUrl().replace(/\/$/, "")}${src.startsWith("/") ? src : `/${src}`}`

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")

const fill = (template: string, values: Record<string, string>) =>
  template.replaceAll(/\{\{\s*([a-zA-Z]+)\s*\}\}/g, (_, key: string) => values[key] ?? "")

const wrap = async (input: {
  templateId: EmailTemplateId
  values: Record<string, string>
  href?: string
}) => {
  const document = await getPublishedDocument()
  const copy = await getEmailTemplateCopy(input.templateId)
  const values = {
    senderName: document.email.senderName,
    supportEmail: document.email.supportEmail,
    footer: document.email.footer,
    title: "",
    body: "",
    url: "",
    code: "",
    href: input.href ?? "",
    ...input.values,
  }
  const subject = fill(copy.subject, values).trim() || DEFAULT_EMAIL_TEMPLATES[input.templateId].subject
  const body = fill(copy.body, values).trim()
  const linkHref = input.href ?? values.url
  const link = linkHref ? `<p><a href="${escapeHtml(linkHref)}">Open the portal</a></p>` : ""
  const logoSrc = document.identity.logoSrc || document.email.logoSrc
  const logo =
    logoSrc && !logoSrc.endsWith("/images/hero-bg.jpg")
      ? `<p><img src="${absoluteAsset(logoSrc)}" alt="${escapeHtml(document.identity.logoAlt)}" height="48" style="height:48px;width:auto;max-width:180px" /></p>`
      : ""
  const bodyHtml = escapeHtml(body).replaceAll("\n", "<br />")
  return {
    subject: subject.includes(document.email.senderName) ? subject : `${document.email.senderName}: ${subject}`,
    text: `${body}\n\n${document.email.footer}\n${document.email.supportEmail}`,
    html: `${logo}<p>${bodyHtml}</p>${link}<p>${escapeHtml(document.email.footer)}</p><p>${escapeHtml(document.email.supportEmail)}</p>`,
  }
}

export const verificationEmail = (url: string) =>
  wrap({
    templateId: "verification",
    values: { url, href: url },
    href: url,
  })

export const otpEmail = (code: string) =>
  wrap({
    templateId: "otp",
    values: { code },
  })

export const resetPasswordEmail = (url: string) =>
  wrap({
    templateId: "reset",
    values: { url, href: url },
    href: url,
  })

export const genericNoticeEmail = (title: string, body: string, href?: string) =>
  wrap({
    templateId: "generic",
    values: { title, body, href: href ?? "" },
    href,
  })
