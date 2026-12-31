"use client"

import Image from "next/image"
import Link from "next/link"
import { useState } from "react"
import { Menu, X } from "lucide-react"
import { Button } from "@/ui/button"
import type { NavItem } from "@/school/school.config"

type PublicHeaderProps = {
  centreName: string
  shortName: string
  logoSrc: string
  logoAlt: string
  nav: NavItem[]
}

export const PublicHeader = ({
  centreName,
  shortName,
  logoSrc,
  logoAlt,
  nav,
}: PublicHeaderProps) => {
  const [isOpen, setIsOpen] = useState(false)

  const handleToggle = () => setIsOpen((open) => !open)
  const handleClose = () => setIsOpen(false)

  return (
    <header className="border-b border-[var(--color-border)] bg-[var(--color-card)]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex min-h-11 items-center gap-3">
          <Image src={logoSrc} alt={logoAlt} width={40} height={40} />
          <span className="flex flex-col">
            <span className="font-[family-name:var(--font-display)] text-lg font-semibold">
              {shortName}
            </span>
            <span className="text-sm text-[var(--color-secondary)]">{centreName}</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex min-h-11 items-center rounded-[var(--radius)] px-3 text-base hover:bg-[var(--color-muted)]"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          <Button href="/login" variant="secondary">
            Sign in
          </Button>
          <Button href="/register">Create account</Button>
        </div>
        <button
          type="button"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[var(--radius)] md:hidden"
          aria-expanded={isOpen}
          aria-controls="mobile-nav"
          aria-label={isOpen ? "Close menu" : "Open menu"}
          onClick={handleToggle}
        >
          {isOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>
      {isOpen ? (
        <nav id="mobile-nav" className="border-t border-[var(--color-border)] px-4 py-3 md:hidden" aria-label="Mobile">
          <ul className="flex flex-col gap-1">
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="flex min-h-11 items-center rounded-[var(--radius)] px-3 hover:bg-[var(--color-muted)]"
                  onClick={handleClose}
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/login" className="flex min-h-11 items-center px-3" onClick={handleClose}>
                Sign in
              </Link>
            </li>
            <li>
              <Link href="/register" className="flex min-h-11 items-center px-3" onClick={handleClose}>
                Create account
              </Link>
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  )
}
