import type { ReactNode } from "react"
import { getPublicNav, getSchoolConfig } from "@/server/config/school"
import { PublicFooter } from "@/ui/public-footer"
import { PublicHeader } from "@/ui/public-header"

export const PublicShell = async ({
  children,
  wide = false,
}: {
  children: ReactNode
  wide?: boolean
}) => {
  const school = getSchoolConfig()
  const nav = await getPublicNav()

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
        nav={nav}
      />
      <main id="main" className={wide ? "flex-1" : "mx-auto w-full max-w-7xl flex-1 px-4 py-10"}>
        {children}
      </main>
      <PublicFooter
        shortName={school.shortName}
        centreName={school.centreName}
        schoolName={school.schoolName}
        supportEmail={school.supportEmail}
        contactPhone={school.contactPhone}
        address={school.address}
        privacyLabel={school.legal.privacyLabel}
        termsLabel={school.legal.termsLabel}
      />
    </div>
  )
}
