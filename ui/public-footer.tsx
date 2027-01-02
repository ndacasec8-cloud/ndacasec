import type { ReactNode } from "react"
import Link from "next/link"
import { Clock, Facebook, Globe, Instagram, Linkedin, Mail, MapPin, Phone, Twitter, Youtube } from "lucide-react"
import type { BrandLogoImage } from "@/server/customiser/document"
import { BrandLogo, type LogoStyle } from "@/ui/brand-logo"
import {
  audienceFooterLinks,
  fillFooterLine,
  socialIconKind,
  telHref,
  type FooterLink,
  type SocialIconKind,
} from "@/ui/footer-links"
import { NewsletterForm } from "@/ui/newsletter-form"
import type { ModuleKey, NavItem } from "@/school/school.config"

type PublicFooterProps = {
  shortName: string
  centreName: string
  schoolName: string
  supportEmail: string
  contactPhone: string
  address: string
  officeHours: string
  aboutLabel: string
  contactLabel: string
  privacyLabel: string
  termsLabel: string
  faqLabel: string
  footerText: string
  newsletterText: string
  quickLinksLabel: string
  audienceLinksLabel: string
  copyrightLine: string
  designedBy: string
  logo: BrandLogoImage | null
  logoStyle?: LogoStyle
  logoBadge?: boolean
  socialLinks: { label: string; href: string }[]
  nav: NavItem[]
  modules: Record<ModuleKey, boolean>
  employerSignup: boolean
  columns: {
    brand: boolean
    quickLinks: boolean
    audience: boolean
    contact: boolean
    newsletter: boolean
    officeHours: boolean
    socialLinks: boolean
  }
  preview?: boolean
  extraQuickLinks?: FooterLink[]
}

const Column = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="min-w-0">
    <h2 className="mb-2 text-sm font-semibold uppercase tracking-[0.14em] text-[var(--color-footer-heading)]">{title}</h2>
    {children}
  </div>
)

const SOCIAL_ICONS: Record<SocialIconKind, typeof Globe> = {
  facebook: Facebook,
  instagram: Instagram,
  linkedin: Linkedin,
  youtube: Youtube,
  twitter: Twitter,
  link: Globe,
}

const LinkList = ({ links }: { links: FooterLink[] }) => (
  <ul className="text-sm text-[var(--color-footer-muted)]">
    {links.map((link) => (
      <li key={`${link.href}-${link.label}`}>
        <Link href={link.href} className="inline-flex min-h-9 items-center hover:underline">
          {link.label}
        </Link>
      </li>
    ))}
  </ul>
)

export const PublicFooter = ({
  shortName,
  centreName,
  schoolName,
  supportEmail,
  contactPhone,
  address,
  officeHours,
  aboutLabel,
  contactLabel,
  privacyLabel,
  termsLabel,
  faqLabel,
  footerText,
  newsletterText,
  quickLinksLabel,
  audienceLinksLabel,
  copyrightLine,
  designedBy,
  logo,
  logoStyle = "plain",
  logoBadge = true,
  socialLinks,
  nav,
  modules,
  employerSignup,
  columns,
  preview = false,
  extraQuickLinks = [],
}: PublicFooterProps) => {
  const year = new Date().getFullYear()
  const quickLinks = [
    { href: "/about", label: aboutLabel },
    { href: "/contact", label: contactLabel },
    { href: "/faq", label: faqLabel },
    ...extraQuickLinks,
  ]
  const audience = audienceFooterLinks({ nav, modules, employerSignup })
  const visible = [columns.brand, columns.quickLinks, columns.audience, columns.contact, columns.newsletter].filter(Boolean).length
  const gridClass =
    visible <= 1
      ? "grid-cols-1"
      : visible === 2
        ? "@md:grid-cols-2"
        : visible === 3
          ? "@md:grid-cols-2 @5xl:grid-cols-3"
          : columns.brand
            ? "@md:grid-cols-2 @5xl:grid-cols-[minmax(0,1.45fr)_repeat(3,minmax(0,1fr))]"
            : "@md:grid-cols-2 @5xl:grid-cols-4"
  const wideGrid =
    visible >= 5 && columns.brand
      ? "@md:grid-cols-2 @5xl:grid-cols-[minmax(0,1.45fr)_repeat(4,minmax(0,1fr))]"
      : gridClass
  const copyright = fillFooterLine(copyrightLine, { year, centreName, schoolName, shortName })
  const credit = designedBy.trim()
    ? fillFooterLine(designedBy, { year, centreName, schoolName, shortName })
    : ""

  return (
    <footer className="mt-auto border-t border-[color-mix(in_srgb,var(--color-footer-muted)_40%,transparent)] bg-[var(--color-footer)] py-10 text-[var(--color-footer-muted)]">
      <div className="@container mx-auto max-w-7xl px-4">
        <div
          className={`grid gap-8 ${wideGrid}`}
        >
          {columns.brand ? (
            <div className="min-w-0 @md:col-span-2 @5xl:col-span-1">
              <div className="mb-3 flex items-center gap-3">
                {logo ? (
                  <span className={logoBadge ? "inline-flex rounded-md bg-[var(--color-card)] p-1.5" : "inline-flex"}>
                    <BrandLogo logo={logo} logoStyle={logoStyle} size="lg" />
                  </span>
                ) : (
                  <span className="text-lg font-black text-[var(--color-footer-muted)]">{shortName}</span>
                )}
                <span>
                  <span className="block text-base font-semibold text-[var(--color-footer-muted)]">{centreName}</span>
                  <span className="block text-sm text-[var(--color-footer-muted)] opacity-80">{schoolName}</span>
                </span>
              </div>
              <p className="max-w-sm text-sm leading-6 text-[var(--color-footer-muted)]">{footerText}</p>
              {columns.socialLinks && socialLinks.length > 0 ? (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {socialLinks.map((link) => {
                    const Icon = SOCIAL_ICONS[socialIconKind(link.label, link.href)]
                    return (
                      <li key={`${link.href}-${link.label}`}>
                        <a
                          href={link.href}
                          aria-label={link.label}
                          rel="noopener noreferrer"
                          target="_blank"
                          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded border border-[color-mix(in_srgb,var(--color-footer-muted)_45%,transparent)] text-[var(--color-footer-muted)] hover:underline"
                        >
                          <Icon size={18} aria-hidden="true" />
                        </a>
                      </li>
                    )
                  })}
                </ul>
              ) : null}
            </div>
          ) : null}
          {columns.quickLinks ? (
            <Column title={quickLinksLabel}>
              <LinkList links={quickLinks} />
            </Column>
          ) : null}
          {columns.audience ? (
            <Column title={audienceLinksLabel}>
              <LinkList links={audience} />
            </Column>
          ) : null}
          {columns.contact ? (
            <Column title="Contact">
              <ul className="space-y-1 text-sm text-[var(--color-footer-muted)]">
                {address ? (
                  <li className="flex gap-2">
                    <MapPin size={16} className="mt-1 shrink-0" aria-hidden="true" />
                    <span>{address}</span>
                  </li>
                ) : null}
                {contactPhone ? (
                  <li>
                    <a href={telHref(contactPhone)} className="inline-flex min-h-9 items-center gap-2 hover:underline">
                      <Phone size={16} aria-hidden="true" />
                      {contactPhone}
                    </a>
                  </li>
                ) : null}
                {supportEmail ? (
                  <li>
                    <a href={`mailto:${supportEmail}`} className="inline-flex min-h-9 items-center gap-2 hover:underline">
                      <Mail size={16} aria-hidden="true" />
                      {supportEmail}
                    </a>
                  </li>
                ) : null}
                {columns.officeHours && officeHours ? (
                  <li className="flex gap-2">
                    <Clock size={16} className="mt-1 shrink-0" aria-hidden="true" />
                    <span>{officeHours}</span>
                  </li>
                ) : null}
              </ul>
            </Column>
          ) : null}
          {columns.newsletter ? (
            <Column title="Newsletter">
              <p className="mb-3 text-sm text-[var(--color-footer-muted)]">{newsletterText}</p>
              <NewsletterForm supportEmail={supportEmail} preview={preview} />
            </Column>
          ) : null}
        </div>
        <div className="mt-8 flex flex-col gap-3 border-t border-[color-mix(in_srgb,var(--color-footer-muted)_40%,transparent)] pt-5 text-sm text-[var(--color-footer-muted)] @md:flex-row @md:items-center @md:justify-between">
          <p>
            © {year} {copyright}
          </p>
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            <Link href="/privacy" className="inline-flex min-h-11 items-center hover:underline">{privacyLabel}</Link>
            <Link href="/terms" className="inline-flex min-h-11 items-center hover:underline">{termsLabel}</Link>
            {credit ? <span className="inline-flex min-h-11 items-center">{credit}</span> : null}
          </p>
        </div>
      </div>
    </footer>
  )
}
