"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { Menu, X } from "lucide-react"
import type { NavItem } from "@/school/school.config"

type PublicHeaderProps = {
  centreName: string
  schoolName: string
  shortName: string
  logoSrc?: string
  logoAlt?: string
  nav: NavItem[]
}

export const PublicHeader = ({ centreName, schoolName, shortName, logoSrc, logoAlt, nav }: PublicHeaderProps) => {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)
  const [logoFailed, setLogoFailed] = useState(false)

  return (
    <header className="sticky top-0 z-50 w-full bg-[var(--color-primary)] shadow-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5">
        <Link href="/" className="flex min-h-11 items-center gap-3">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white shadow-inner">
            {logoSrc && !logoFailed ? (
              <img
                src={logoSrc}
                alt={logoAlt || centreName}
                className="h-full w-full object-contain p-1"
                onError={() => setLogoFailed(true)}
              />
            ) : (
              <span className="text-sm font-black leading-none text-[var(--color-primary)]">{shortName}</span>
            )}
          </span>
          <span>
            <span className="block text-lg font-extrabold leading-tight text-white">{centreName}</span>
            <span className="block text-sm text-emerald-100">{schoolName}</span>
          </span>
        </Link>
        <div className="flex items-center gap-4">
          <button
            type="button"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white md:hidden"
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
                    active ? "bg-[var(--color-primary-dark)] text-white" : "text-white hover:bg-[var(--color-primary-dark)]"
                  }`}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>
          <Link
            href="/login"
            className="hidden min-h-11 items-center rounded-md bg-[var(--color-primary-dark)] px-6 text-sm font-bold text-white hover:bg-[var(--color-navy)] md:inline-flex"
          >
            Login
          </Link>
        </div>
      </div>
      {isOpen ? (
        <nav id="mobile-nav" className="border-t border-white/10 bg-[var(--color-primary-dark)] px-4 py-3 md:hidden" aria-label="Mobile">
          <ul className="flex flex-col gap-1">
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="flex min-h-11 items-center rounded px-3 text-emerald-50"
                  onClick={() => setIsOpen(false)}
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/login" className="flex min-h-11 items-center px-3 text-white" onClick={() => setIsOpen(false)}>
                Login
              </Link>
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  )
}
