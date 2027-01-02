"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState, type ReactNode } from "react"
import {
  Briefcase,
  CalendarCheck,
  CalendarDays,
  ClipboardList,
  FileText,
  FolderOpen,
  GraduationCap,
  LayoutDashboard,
  Menu,
  ScrollText,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
  X,
} from "lucide-react"
import type { BrandLogoImage } from "@/server/customiser/document"
import { BrandLogo, type LogoStyle } from "@/ui/brand-logo"
import { LogoutButton } from "@/ui/logout-button"
import type { DashboardIcon, DashboardNavItem } from "@/ui/dashboard-nav"

const icons: Record<DashboardIcon, ReactNode> = {
  dashboard: <LayoutDashboard size={18} aria-hidden="true" />,
  jobs: <Briefcase size={18} aria-hidden="true" />,
  events: <CalendarDays size={18} aria-hidden="true" />,
  resources: <FolderOpen size={18} aria-hidden="true" />,
  applications: <ClipboardList size={18} aria-hidden="true" />,
  bookings: <CalendarCheck size={18} aria-hidden="true" />,
  users: <Users size={18} aria-hidden="true" />,
  profile: <UserRound size={18} aria-hidden="true" />,
  reports: <FileText size={18} aria-hidden="true" />,
  audit: <ScrollText size={18} aria-hidden="true" />,
  settings: <Settings size={18} aria-hidden="true" />,
  verify: <ShieldCheck size={18} aria-hidden="true" />,
  training: <GraduationCap size={18} aria-hidden="true" />,
  clinic: <FileText size={18} aria-hidden="true" />,
  directory: <Users size={18} aria-hidden="true" />,
  outcomes: <ClipboardList size={18} aria-hidden="true" />,
  roles: <ShieldCheck size={18} aria-hidden="true" />,
}

export const DashboardFrame = ({
  shortName,
  logo,
  logoStyle,
  portalTitle,
  accountLabel,
  userName,
  title,
  nav,
  children,
}: {
  shortName: string
  logo: BrandLogoImage | null
  logoStyle?: LogoStyle
  portalTitle: string
  accountLabel: string
  userName: string
  title: string
  nav: DashboardNavItem[]
  children: ReactNode
}) => {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {open ? (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        />
      ) : null}
      <aside
        className={`fixed top-0 left-0 z-40 flex h-full w-64 flex-col bg-[var(--color-sidebar,var(--color-navy))] text-white transition-transform duration-200 ease-in-out lg:static lg:z-auto lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            {logo ? (
              <BrandLogo logo={logo} logoStyle={logoStyle} className="h-10 max-w-[120px] flex-shrink-0 md:h-10" />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded bg-white/10">
                <GraduationCap size={18} aria-hidden="true" />
              </div>
            )}
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-white/70">{shortName}</p>
              <p className="text-sm font-semibold">{portalTitle}</p>
            </div>
          </div>
          <button type="button" className="min-h-11 min-w-11 text-white lg:hidden" aria-label="Close sidebar" onClick={() => setOpen(false)}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <p className="border-b border-white/10 px-5 py-3 text-xs text-white/80">{accountLabel}</p>
        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Dashboard">
          <ul className="space-y-0.5">
            {nav.map((item) => {
              const isSection = item.href.split("/").length > 2
              const active = pathname === item.href || (isSection && pathname.startsWith(`${item.href}/`))
              return (
                <li key={`${item.href}-${item.label}`}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={`flex min-h-11 items-center gap-3 rounded px-3 text-sm ${
                      active ? "bg-white/15 font-medium text-white" : "text-white/80 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <span className="flex-shrink-0">{icons[item.icon]}</span>
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
        <div className="border-t border-white/10 px-5 py-4">
          <Link href="/" className="text-sm text-white/80 hover:text-white">
            Back to portal
          </Link>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex flex-shrink-0 items-center justify-between border-b border-gray-200 bg-white px-4 py-3 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded text-gray-600 hover:bg-gray-100 lg:hidden"
              aria-label="Open menu"
              onClick={() => setOpen(true)}
            >
              <Menu size={20} aria-hidden="true" />
            </button>
            <h1 className="text-base font-semibold text-gray-900">{title}</h1>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/account" className="hidden min-h-11 items-center text-sm font-medium text-gray-700 sm:inline-flex">
              {userName}
            </Link>
            <LogoutButton />
          </div>
        </header>
        <main id="main" className="flex-1 overflow-y-auto p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
