"use client"

import { useState } from "react"
import type { OverlayDocument } from "@/server/customiser/document"
import { uploadedLogo } from "@/server/customiser/document"
import { BrandLogo } from "@/ui/brand-logo"
import { PublicFooter } from "@/ui/public-footer"

export type PreviewView = "home" | "login" | "signup" | "dashboard"

export type PreviewJump = {
  tab: "Identity" | "Theme" | "Home" | "Pages" | "Navigation" | "Auth"
  fieldId: string
}

const VIEWS: { id: PreviewView; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "login", label: "Login" },
  { id: "signup", label: "Sign up" },
  { id: "dashboard", label: "Dashboard" },
]

export const CustomiserPreview = ({
  document,
  publishedName,
  publishedVersion,
  unsaved,
  onJump,
  onPreviewFullPage,
}: {
  document: OverlayDocument
  publishedName: string
  publishedVersion: number
  unsaved: boolean
  onJump: (jump: PreviewJump) => void
  onPreviewFullPage: () => void
}) => {
  const [view, setView] = useState<PreviewView>("home")
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop")
  const [hovered, setHovered] = useState<string | null>(null)
  const logo = uploadedLogo(document.identity)
  const slide = document.home.slides[0]
  const nav = document.nav.slice(0, 4)

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--color-foreground)]">Live preview</p>
        {unsaved ? (
          <p className="rounded-full bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-900">Unsaved changes</p>
        ) : (
          <p className="text-xs text-[var(--color-muted-foreground)]">All changes saved</p>
        )}
      </div>
      <div className="ui-tabs" role="tablist" aria-label="Preview page">
        {VIEWS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={view === item.id}
            className="ui-tab"
            onClick={() => setView(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="ui-tabs" role="tablist" aria-label="Preview device">
          <button type="button" role="tab" aria-selected={device === "desktop"} className="ui-tab" onClick={() => setDevice("desktop")}>
            Desktop
          </button>
          <button type="button" role="tab" aria-selected={device === "mobile"} className="ui-tab" onClick={() => setDevice("mobile")}>
            Mobile
          </button>
        </div>
        <button type="button" className="ui-tab" onClick={onPreviewFullPage}>
          Preview full page
        </button>
      </div>
      <div className={`overflow-hidden rounded-xl border border-[var(--color-border)] shadow-sm ${device === "mobile" ? "mx-auto w-[min(100%,390px)]" : "w-full"}`} style={{ background: document.theme.background, color: document.theme.text, fontFamily: document.theme.fontFamily }}>
        {view === "home" ? (
          <>
            <button type="button" className="flex w-full items-center justify-between gap-2 px-3 py-3 text-left" style={{ background: document.theme.headerBackground, color: document.theme.headerText }} onClick={() => onJump({ tab: "Theme", fieldId: "headerBackground" })}>
              <span className="flex min-w-0 items-center gap-2">
                {logo ? <BrandLogo logo={logo} logoStyle={document.identity.logoStyle} size="sm" /> : <span className="text-xs font-black">{document.identity.shortName}</span>}
                {document.identity.showCentreName ? (
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold">{document.identity.centreName}</span>
                    <span className="block truncate text-xs">{document.identity.schoolName}</span>
                  </span>
                ) : null}
              </span>
              <span
                className="rounded px-2 py-1 text-xs font-semibold"
                style={{ background: document.theme.headerButtonBackground, color: document.theme.headerButtonText }}
                onClick={(event) => {
                  event.stopPropagation()
                  onJump({ tab: "Theme", fieldId: "headerButtonBackground" })
                }}
              >
                Login
              </span>
            </button>
            <div className="flex flex-wrap gap-1 px-3 py-2" style={{ background: document.theme.headerBackground }}>
              {nav.map((item, index) => {
                const active = index === 0
                const hover = hovered === item.href
                return (
                  <button
                    key={`${item.href}-${item.label}`}
                    type="button"
                    className="px-2 py-1 text-xs font-semibold"
                    style={{
                      background: "transparent",
                      color: active
                        ? document.theme.headerActiveText
                        : hover
                          ? document.theme.headerHoverText
                          : document.theme.headerText,
                      borderBottom: `3px solid ${
                        active
                          ? document.theme.headerActiveBackground
                          : hover
                            ? document.theme.headerHoverBackground
                            : "transparent"
                      }`,
                    }}
                    onMouseEnter={() => setHovered(item.href)}
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => onJump({ tab: "Navigation", fieldId: "nav-label-0" })}
                  >
                    {item.label}
                  </button>
                )
              })}
            </div>
            <p className="px-3 pb-2 text-[11px] text-[var(--color-muted-foreground)]">The first menu item is active. Hover another item to see the hover colours.</p>
            <button
              type="button"
              className="block w-full bg-cover bg-center px-4 py-8 text-left text-white"
              style={{
                backgroundColor: document.theme.bannerBackground,
                backgroundImage: slide?.image ? `linear-gradient(color-mix(in srgb, ${document.theme.primary} 70%, transparent), color-mix(in srgb, ${document.theme.primary} 70%, transparent)), url('${slide.image}')` : undefined,
                color: document.theme.bannerText,
              }}
              onClick={() => onJump({ tab: "Home", fieldId: "slide-title-0" })}
            >
              <span className="block text-xs font-semibold uppercase tracking-wider">{slide?.eyebrow}</span>
              <span className="mt-1 block text-lg font-bold leading-snug">{slide?.title ?? document.identity.centreName}</span>
              <span className="mt-1 block text-sm">{slide?.subtitle}</span>
              <span className="mt-3 inline-block rounded px-3 py-1 text-xs font-semibold" style={{ background: document.theme.primary, color: document.theme.bannerText }}>
                {slide?.primary.label ?? "Explore"}
              </span>
            </button>
            <div>
              <button
                type="button"
                className="block w-full px-3 py-2 text-left text-xs underline"
                onClick={() => onJump({ tab: "Pages", fieldId: "footerText" })}
              >
                Edit footer
              </button>
              <PublicFooter
                preview
                shortName={document.identity.shortName}
                centreName={document.identity.centreName}
                schoolName={document.identity.schoolName}
                supportEmail={document.identity.supportEmail}
                contactPhone={document.identity.phone}
                address={document.identity.address}
                officeHours={document.identity.officeHours}
                aboutLabel={document.legal.aboutLabel}
                contactLabel={document.legal.contactLabel}
                privacyLabel={document.legal.footerPrivacyLabel}
                termsLabel={document.legal.footerTermsLabel}
                faqLabel={document.legal.faqLabel}
                footerText={document.pages.footerText}
                newsletterText={document.pages.newsletterText}
                quickLinksLabel={document.pages.quickLinksLabel}
                audienceLinksLabel={document.pages.audienceLinksLabel}
                copyrightLine={document.pages.copyrightLine}
                designedBy={document.pages.designedBy}
                logo={logo}
                logoStyle={document.identity.logoStyle}
                logoBadge={document.identity.footerLogoBadge}
                socialLinks={document.identity.socialLinks}
                nav={document.nav}
                modules={document.modules}
                employerSignup={document.auth.publicEmployerSignup}
                columns={document.pages.footerColumns}
              />
            </div>
          </>
        ) : null}
        {view === "login" || view === "signup" ? (
          <button
            type="button"
            className="block w-full px-4 py-8 text-left"
            style={{ background: `linear-gradient(135deg, ${document.theme.primary}, ${document.theme.primaryDark})` }}
            onClick={() => onJump({ tab: "Auth", fieldId: view === "login" ? "loginTitle" : "registerTitle" })}
          >
            <span className="mx-auto block max-w-sm rounded-2xl bg-[var(--color-card)] p-5 text-[var(--color-foreground)] shadow-lg">
              {logo ? (
                <span className="mb-3 flex justify-center">
                  <BrandLogo logo={logo} logoStyle={document.identity.logoStyle} />
                </span>
              ) : null}
              <span className="block text-center text-lg font-bold" style={{ color: document.theme.heading }}>
                {view === "login" ? document.auth.loginTitle : document.auth.registerTitle}
              </span>
              <span className="mt-1 block text-center type-help">
                {view === "login" ? document.auth.loginSubtitle : document.auth.registerSubtitle}
              </span>
              <span className="mt-4 block h-10 rounded border border-[var(--color-border)] bg-[var(--color-muted)]" />
              <span className="mt-2 block h-10 rounded border border-[var(--color-border)] bg-[var(--color-muted)]" />
              <span className="mt-3 flex min-h-11 items-center justify-center rounded text-sm font-semibold" style={{ background: document.theme.primary, color: document.theme.bannerText }}>
                {view === "login" ? "Secure Login" : "Create account"}
              </span>
            </span>
          </button>
        ) : null}
        {view === "dashboard" ? (
          <div className="grid min-h-64 grid-cols-[88px_1fr]">
            <button
              type="button"
              className="p-3 text-left text-xs text-white"
              style={{ background: document.theme.sidebar }}
              onClick={() => onJump({ tab: "Theme", fieldId: "sidebar" })}
            >
              {logo ? <BrandLogo logo={logo} logoStyle={document.identity.logoStyle} size="sm" className="mb-2 max-w-[72px]" /> : null}
              <span className="block font-semibold">{document.portalTitles.system_admin}</span>
              <span className="mt-2 block opacity-80">Overview</span>
              <span className="mt-1 block opacity-70">Customiser</span>
            </button>
            <div className="p-4">
              <p className="text-sm font-bold" style={{ color: document.theme.heading }}>{document.dashboardTitles.system_admin}</p>
              <p className="mt-2 text-xs">Dashboard colours follow the sidebar and primary settings.</p>
              <span className="mt-3 inline-flex min-h-11 items-center rounded px-3 text-xs font-semibold" style={{ background: document.theme.primary, color: document.theme.bannerText }}>
                Save
              </span>
            </div>
          </div>
        ) : null}
      </div>
      <div className="text-xs text-[var(--color-muted-foreground)]">
        <p>Published centre: <span className="font-medium text-[var(--color-heading)]">{publishedName}</span></p>
        <p>Published version: <span className="font-medium text-[var(--color-heading)]">{publishedVersion}</span></p>
      </div>
    </div>
  )
}
