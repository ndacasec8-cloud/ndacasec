import type { ReactNode } from "react"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { uploadedLogo } from "@/server/customiser/document"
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
  const logo = uploadedLogo(document.identity)
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[var(--color-primary)] via-[var(--color-primary-dark)] to-[var(--color-navy)] p-4">
      <div className="relative z-10 my-8 w-full max-w-md rounded-2xl bg-[var(--color-card)] p-8 shadow-2xl">
        <div className="mb-8 text-center">
          {logo ? (
            <div className="mb-4 flex justify-center">
              <BrandLogo logo={logo} logoStyle={document.identity.logoStyle} />
            </div>
          ) : (
            <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-[var(--color-primary)] text-[var(--color-on-primary)] shadow-lg">
              {icon}
            </div>
          )}
          <h1 className="mb-2 text-2xl font-bold text-[var(--color-heading)]">{title}</h1>
          <p className="text-[var(--color-foreground)]">{subtitle}</p>
        </div>
        {children}
        <div className="mt-6 border-t border-[var(--color-border)] pt-6 text-center">
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[var(--color-foreground)] hover:text-[var(--color-link)]">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to homepage
          </Link>
        </div>
      </div>
    </div>
  )
}
