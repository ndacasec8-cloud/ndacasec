import type { ReactNode } from "react"
import { ROLE_HOME } from "@/server/auth/roles"
import { getPortalSession } from "@/server/auth/session"
import { getPublicNav } from "@/server/config/school"
import { uploadedLogo } from "@/server/customiser/document"
import { listPublishedPages } from "@/server/services/content"
import { getLiveSchoolConfig, getPublishedDocument } from "@/server/services/overlay"
import { PageBanner } from "@/ui/page-banner"
import { PublicFooter } from "@/ui/public-footer"
import { PublicHeader } from "@/ui/public-header"

export const PublicShell = async ({
  children,
  wide = false,
  banner,
}: {
  children: ReactNode
  wide?: boolean
  banner?: { title: string; crumb: string }
}) => {
  const school = await getLiveSchoolConfig()
  const document = await getPublishedDocument()
  const nav = await getPublicNav()
  const publishedPages = await listPublishedPages().catch(() => [])
  const session = await getPortalSession()
  const fullWidth = wide || Boolean(banner)
  const account = session
    ? {
        href: ROLE_HOME[session.account.role],
        label: session.account.fullName.split(" ")[0] || "My account",
      }
    : null

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-card)]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-[var(--color-card)] focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <PublicHeader
        centreName={school.centreName}
        schoolName={school.schoolName}
        shortName={school.shortName}
        logo={uploadedLogo(document.identity)}
        logoStyle={document.identity.logoStyle}
        showCentreName={document.identity.showCentreName}
        nav={nav}
        account={account}
      />
      <main id="main" className={fullWidth ? "flex-1" : "mx-auto w-full max-w-7xl flex-1 px-4 py-10"}>
        {banner ? <PageBanner title={banner.title} crumb={banner.crumb} /> : null}
        {banner ? <div className="mx-auto w-full max-w-7xl px-4 py-10">{children}</div> : children}
      </main>
      <PublicFooter
        shortName={school.shortName}
        centreName={school.centreName}
        schoolName={school.schoolName}
        supportEmail={school.supportEmail}
        contactPhone={school.contactPhone}
        address={school.address}
        officeHours={document.identity.officeHours}
        aboutLabel={school.legal.aboutLabel}
        contactLabel={school.legal.contactLabel}
        privacyLabel={school.legal.footerPrivacyLabel}
        termsLabel={school.legal.footerTermsLabel}
        faqLabel={school.legal.faqLabel}
        footerText={document.pages.footerText}
        newsletterText={document.pages.newsletterText}
        quickLinksLabel={document.pages.quickLinksLabel}
        audienceLinksLabel={document.pages.audienceLinksLabel}
        copyrightLine={document.pages.copyrightLine}
        designedBy={document.pages.designedBy}
        logo={uploadedLogo(document.identity)}
        logoStyle={document.identity.logoStyle}
        logoBadge={document.identity.footerLogoBadge}
        socialLinks={document.identity.socialLinks}
        nav={nav}
        modules={school.modules}
        employerSignup={school.publicEmployerSignup}
        columns={document.pages.footerColumns}
        extraQuickLinks={publishedPages.map((page) => ({ href: `/pages/${page.slug}`, label: page.title }))}
      />
    </div>
  )
}
