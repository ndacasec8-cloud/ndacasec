"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { Menu, X } from "lucide-react"
import type { NavItem } from "@/school/school.config"
import type { BrandLogoImage } from "@/server/customiser/document"
import { BrandLogo, type LogoStyle } from "@/ui/brand-logo"

type PublicHeaderProps = {
  centreName: string
  schoolName: string
  shortName: string
  logo: BrandLogoImage | null
  logoStyle?: LogoStyle
  showCentreName?: boolean
  nav: NavItem[]
  account?: { href: string; label: string } | null
}

export const PublicHeader = ({
  centreName,
  schoolName,
  shortName,
  logo,
  logoStyle = "plain",
  showCentreName = true,
  nav,
  account = null,
}: PublicHeaderProps) => {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)
  const [logoFailed, setLogoFailed] = useState(false)
  const showLogo = Boolean(logo) && !logoFailed
  const accountHref = account?.href ?? "/login"
  const accountLabel = account?.label ?? "Login"

  return (
    <header className="sticky top-0 z-50 w-full bg-[var(--color-header)] shadow-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4">
        <Link href="/" className="flex min-h-11 items-center gap-3">
          {showLogo && logo ? (
            <BrandLogo logo={logo} logoStyle={logoStyle} onError={() => setLogoFailed(true)} />
          ) : (
            <span className="text-sm font-black leading-none text-[var(--color-header-text)]">{shortName}</span>
          )}
          {showCentreName ? (
            <span>
              <span className="block text-lg font-extrabold leading-tight text-[var(--color-header-text)]">{centreName}</span>
              <span className="block text-sm text-[var(--color-header-text)]">{schoolName}</span>
            </span>
          ) : null}
        </Link>
        <div className="flex items-center gap-4">
          <button
            type="button"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-[var(--color-header-text)]/20 text-[var(--color-header-text)] md:hidden"
            aria-expanded={isOpen}
            aria-controls="mobile-nav"
            aria-label={isOpen ? "Close menu" : "Open menu"}
            onClick={() => setIsOpen((open) => !open)}
          >
            {isOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
          <nav className="ui-tabs hidden items-center md:flex" aria-label="Primary">
            {nav.map((item) => {
              const active = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className="ui-tab ui-tab-header"
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>
          <Link
            href={accountHref}
            className="hidden min-h-11 items-center rounded-md bg-[var(--color-header-button)] px-6 text-sm font-bold text-[var(--color-header-button-text)] hover:bg-[var(--color-button-hover)] md:inline-flex"
          >
            {accountLabel}
          </Link>
        </div>
      </div>
      {isOpen ? (
        <nav id="mobile-nav" className="border-t border-[var(--color-header-text)]/10 bg-[var(--color-header)] px-4 py-3 md:hidden" aria-label="Mobile">
          <ul className="ui-tabs flex flex-col items-stretch gap-0">
            {nav.map((item) => {
              const active = pathname === item.href
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className="ui-tab ui-tab-header w-full justify-start"
                    onClick={() => setIsOpen(false)}
                  >
                    {item.label}
                  </Link>
                </li>
              )
            })}
            <li>
              <Link
                href={accountHref}
                className="mt-2 inline-flex min-h-11 items-center rounded-md bg-[var(--color-header-button)] px-4 text-sm font-bold text-[var(--color-header-button-text)]"
                onClick={() => setIsOpen(false)}
              >
                {accountLabel}
              </Link>
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  )
}
