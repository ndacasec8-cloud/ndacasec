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
}

export const PublicHeader = ({
  centreName,
  schoolName,
  shortName,
  logo,
  logoStyle = "plain",
  showCentreName = true,
  nav,
}: PublicHeaderProps) => {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)
  const [logoFailed, setLogoFailed] = useState(false)
  const showLogo = Boolean(logo) && !logoFailed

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
              <span className="block text-sm text-[var(--color-header-text)] opacity-80">{schoolName}</span>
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
          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
            {nav.map((item) => {
              const active = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex min-h-11 items-center rounded-lg px-3 text-base font-bold ${
                    active
                      ? "bg-[var(--color-header-active)] text-[var(--color-header-active-text)]"
                      : "text-[var(--color-header-text)] hover:bg-[var(--color-header-hover)] hover:text-[var(--color-header-hover-text)]"
                  }`}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>
          <Link
            href="/login"
            className="hidden min-h-11 items-center rounded-md bg-[var(--color-header-button)] px-6 text-sm font-bold text-[var(--color-header-button-text)] hover:bg-[var(--color-button-hover)] md:inline-flex"
          >
            Login
          </Link>
        </div>
      </div>
      {isOpen ? (
        <nav id="mobile-nav" className="border-t border-[var(--color-header-text)]/10 bg-[var(--color-header-active)] px-4 py-3 md:hidden" aria-label="Mobile">
          <ul className="flex flex-col gap-1">
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="flex min-h-11 items-center rounded px-3 text-[var(--color-header-active-text)]"
                  onClick={() => setIsOpen(false)}
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/login"
                className="flex min-h-11 items-center px-3 text-[var(--color-header-button-text)]"
                onClick={() => setIsOpen(false)}
              >
                Login
              </Link>
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  )
}
