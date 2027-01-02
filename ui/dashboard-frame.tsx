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
import { Avatar } from "@/ui/avatar"
import { BrandLogo, type LogoStyle } from "@/ui/brand-logo"
import { LogoutButton } from "@/ui/logout-button"
import { NotificationBell } from "@/ui/notification-bell"
import { PageHeader } from "@/ui/page-header"
import type { DashboardIcon, DashboardNavGroup, DashboardNavItem } from "@/ui/dashboard-nav"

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
  accountId,
  avatarReady,
  avatarVersion,
  title,
  description,
  actions,
  nav,
  groups,
  children,
}: {
  shortName: string
  logo: BrandLogoImage | null
  logoStyle?: LogoStyle
  portalTitle: string
  accountLabel: string
  userName: string
  accountId?: string
  avatarReady?: boolean
  avatarVersion?: number | null
  title: string
  description?: string
  actions?: ReactNode
  nav?: DashboardNavItem[]
  groups?: DashboardNavGroup[]
  children: ReactNode
}) => {
  const sections = groups ?? [{ heading: "", items: nav ?? [] }]
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  return (
    <div data-dashboard-shell className="flex h-dvh overflow-hidden bg-[var(--color-background)]">
      {open ? (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-[color-mix(in_srgb,var(--color-foreground)_40%,transparent)] lg:hidden"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        />
      ) : null}
      <aside
        data-dashboard-sidebar
        className={`fixed inset-y-0 left-0 z-40 flex h-dvh w-64 flex-col overflow-hidden bg-[var(--color-sidebar,var(--color-navy))] text-[var(--color-sidebar-text)] transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-shrink-0 items-center justify-between border-b border-[color-mix(in_srgb,var(--color-sidebar-text)_18%,transparent)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            {logo ? (
              <BrandLogo logo={logo} logoStyle={logoStyle} size="sm" className="max-w-[120px] flex-shrink-0" />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded bg-[color-mix(in_srgb,var(--color-sidebar-text)_12%,transparent)]">
                <GraduationCap size={18} aria-hidden="true" />
              </div>
            )}
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-sidebar-text)] opacity-70">{shortName}</p>
              <p className="text-sm font-semibold">{portalTitle}</p>
            </div>
          </div>
          <button type="button" className="min-h-11 min-w-11 text-[var(--color-sidebar-text)] lg:hidden" aria-label="Close sidebar" onClick={() => setOpen(false)}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <p className="flex-shrink-0 border-b border-[color-mix(in_srgb,var(--color-sidebar-text)_18%,transparent)] px-5 py-3 text-xs text-[var(--color-sidebar-text)] opacity-80">{accountLabel}</p>
        <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-4" aria-label="Dashboard">
          {sections.map((group) => (
            <div key={group.heading || "menu"} className="mb-4">
              {group.heading ? (
                <p className="px-3 pb-1 text-[0.6875rem] font-semibold uppercase tracking-wide text-[var(--color-sidebar-text)] opacity-70">
                  {group.heading}
                </p>
              ) : null}
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const isSection = item.href.split("/").length > 2
                  const active = pathname === item.href || (isSection && pathname.startsWith(`${item.href}/`))
                  return (
                    <li key={`${item.href}-${item.label}`}>
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={`flex min-h-10 items-center gap-2.5 rounded-[var(--radius)] border-l-2 px-3 text-sm transition-colors duration-150 ${
                          active
                            ? "border-[var(--color-primary)] bg-[color-mix(in_srgb,var(--color-sidebar-text)_16%,transparent)] font-medium text-[var(--color-sidebar-text)]"
                            : "border-transparent text-[var(--color-sidebar-text)] opacity-80 hover:bg-[color-mix(in_srgb,var(--color-sidebar-text)_10%,transparent)] hover:opacity-100"
                        }`}
                      >
                        <span className="flex-shrink-0">{icons[item.icon]}</span>
                        {item.label}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="flex-shrink-0 border-t border-[color-mix(in_srgb,var(--color-sidebar-text)_18%,transparent)] px-5 py-4">
          <Link href="/" className="text-sm text-[var(--color-sidebar-text)] opacity-80 hover:opacity-100">
            Back to portal
          </Link>
        </div>
      </aside>
      <div data-dashboard-scroll className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto lg:pl-64">
        <header data-dashboard-header className="sticky top-0 z-20 flex flex-shrink-0 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-card)] px-4 py-3 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded text-[var(--color-foreground)] hover:bg-[var(--color-muted)] lg:hidden"
              aria-label="Open menu"
              onClick={() => setOpen(true)}
            >
              <Menu size={20} aria-hidden="true" />
            </button>
            <p className="text-sm font-medium text-[var(--color-heading)]">{portalTitle}</p>
          </div>
          <div className="flex items-center gap-3">
            <NotificationBell />
            <Link href="/account" className="hidden min-h-11 items-center gap-2 text-sm font-medium text-[var(--color-foreground)] sm:inline-flex">
              <Avatar accountId={accountId} name={userName} size={32} ready={Boolean(avatarReady)} version={avatarVersion} />
              {userName}
            </Link>
            <LogoutButton />
          </div>
        </header>
        <main id="main" data-dashboard-main className="flex-1 p-4 lg:p-6">
          <PageHeader title={title} description={description} actions={actions} />
          {children}
        </main>
      </div>
    </div>
  )
}
