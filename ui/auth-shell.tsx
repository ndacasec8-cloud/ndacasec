import type { ReactNode } from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { getPublishedDocument } from "@/server/services/overlay"
import { BrandLogo } from "@/ui/brand-logo"

export const AuthShell = async ({
  title,
  subtitle,
  icon,
  children,
}: {
  title: string
  subtitle: string
  icon: ReactNode
  children: ReactNode
}) => {
  const document = await getPublishedDocument()
  const logoSrc = document.identity.logoSrc
  const showLogo = Boolean(logoSrc) && !logoSrc.endsWith("/images/hero-bg.jpg")
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[var(--color-primary)] via-[var(--color-primary-dark)] to-[var(--color-navy)] p-4">
      <div className="relative z-10 my-8 w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
        <div className="mb-8 text-center">
          {showLogo ? (
            <div className="mb-4 flex justify-center">
              <BrandLogo
                src={logoSrc}
                alt={document.identity.logoAlt || document.identity.centreName}
                logoStyle={document.identity.logoStyle}
              />
            </div>
          ) : (
            <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-[var(--color-primary)] text-white shadow-lg">
              {icon}
            </div>
          )}
          <h1 className="mb-2 text-2xl font-bold text-[var(--color-heading)]">{title}</h1>
          <p className="text-gray-600">{subtitle}</p>
        </div>
        {children}
        <div className="mt-6 border-t border-gray-100 pt-6 text-center">
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-gray-500 hover:text-[var(--color-primary)]">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to homepage
          </Link>
        </div>
      </div>
    </div>
  )
}
