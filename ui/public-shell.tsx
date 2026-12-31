import type { ReactNode } from "react"
import { getPublicNav, getSchoolConfig } from "@/server/config/school"
import { PublicFooter } from "@/ui/public-footer"
import { PublicHeader } from "@/ui/public-header"

export const PublicShell = async ({ children }: { children: ReactNode }) => {
  const school = getSchoolConfig()
  const nav = await getPublicNav()

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-[var(--color-card)] focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <PublicHeader
        centreName={school.centreName}
        shortName={school.shortName}
        logoSrc={school.logoSrc}
        logoAlt={school.logoAlt}
        nav={nav}
      />
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {children}
      </main>
      <PublicFooter
        centreName={school.centreName}
        supportEmail={school.supportEmail}
        privacyLabel={school.legal.privacyLabel}
        termsLabel={school.legal.termsLabel}
      />
    </div>
  )
}
