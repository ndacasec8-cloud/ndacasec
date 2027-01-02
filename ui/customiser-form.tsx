"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { Alert } from "@/ui/alert"
import { AutoColourField } from "@/ui/auto-colour-field"
import { Button } from "@/ui/button"
import { CustomiserPreview, type PreviewJump } from "@/ui/customiser-preview"
import { Field, Input, Textarea } from "@/ui/field"
import { ImageUpload } from "@/ui/image-upload"
import type { OverlayDocument } from "@/server/customiser/document"
import { defaultOverlayDocument, HOME_SECTIONS, SAFE_FONTS, uploadedLogo } from "@/server/customiser/document"
import { defaultColourAuto, resolveAutoColours, type ColourAutoKey } from "@/server/brand/derive"

import { contrastRatio, suggestDarkerHex } from "@/server/customiser/validate"

const TABS = [
  "Identity",
  "Theme",
  "Home",
  "Pages",
  "Navigation",
  "Labels",
  "Auth",
  "Campus",
  "Profile",
  "Email",
] as const

const DEFAULTS = defaultOverlayDocument()

const defaultSlideImage = (index: number) => (DEFAULTS.home.slides[index] ?? DEFAULTS.home.slides[0]!).image

const THEME_PRESETS = [
  {
    name: "Emerald University",
    primary: "#0D4B3E",
    primaryDark: "#08352C",
    accent: "#C59B27",
    sidebar: "#0A2540",
    footer: "#09211B",
    footerMuted: "#B7D1C9",
    heading: "#0D4B3E",
    text: "#1F2937",
    background: "#F9FAFB",
  },
  {
    name: "Royal Navy",
    primary: "#1E3A8A",
    primaryDark: "#172554",
    accent: "#D97706",
    sidebar: "#1E293B",
    footer: "#111827",
    footerMuted: "#CBD5E1",
    heading: "#1E3A8A",
    text: "#1E293B",
    background: "#F8FAFC",
  },
  {
    name: "Burgundy Classic",
    primary: "#7F1D1D",
    primaryDark: "#450A0A",
    accent: "#B45309",
    sidebar: "#291414",
    footer: "#291414",
    footerMuted: "#E5D3D3",
    heading: "#7F1D1D",
    text: "#1F2937",
    background: "#FAF8F8",
  },
  {
    name: "Slate Modern",
    primary: "#111827",
    primaryDark: "#030712",
    accent: "#0284C7",
    sidebar: "#1E293B",
    footer: "#111827",
    footerMuted: "#CBD5E1",
    heading: "#111827",
    text: "#1E293B",
    background: "#F8FAFC",
  },
] as const

export const CustomiserForm = ({
  initial,
  publishedVersion,
  warnings,
  publishedName,
}: {
  initial: OverlayDocument
  publishedVersion: number
  warnings: string[]
  publishedName: string
}) => {
  const router = useRouter()
  const [tab, setTab] = useState<(typeof TABS)[number]>("Identity")
  const [document, setDocument] = useState(initial)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [liveWarnings, setLiveWarnings] = useState(warnings)
  const [baseline, setBaseline] = useState(() => JSON.stringify(initial))
  const [highlight, setHighlight] = useState<string | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)

  const logo = uploadedLogo(document.identity)
  const resolved = useMemo(() => resolveAutoColours(document), [document])
  const unsaved = JSON.stringify(document) !== baseline

  useEffect(() => {
    if (!highlight) return
    const field = window.document.getElementById(highlight)
    field?.scrollIntoView({ block: "center", behavior: "smooth" })
    if (field instanceof HTMLElement) {
      field.focus()
      field.classList.add("ring-2", "ring-amber-400", "ring-offset-2")
    }
    const timer = window.setTimeout(() => {
      field?.classList.remove("ring-2", "ring-amber-400", "ring-offset-2")
      setHighlight(null)
    }, 1800)
    return () => window.clearTimeout(timer)
  }, [highlight, tab])

  const jumpTo = (jump: PreviewJump) => {
    setTab(jump.tab)
    setHighlight(jump.fieldId)
    setPreviewOpen(false)
  }

  const send = async (action: string, payload: Record<string, unknown> = {}) => {
    setError("")
    setMessage("")
    const response = await fetch("/api/overlay", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, ...payload }),
    })
    const body = (await response.json()) as {
      error?: string
      document?: OverlayDocument
      warnings?: string[]
      version?: number
    }
    if (!response.ok) {
      setError(body.error ?? "The customiser could not save")
      return false
    }
    if (body.document) {
      setDocument(body.document)
      setBaseline(JSON.stringify(body.document))
    } else {
      setBaseline(JSON.stringify(document))
    }
    if (body.warnings) setLiveWarnings(body.warnings)
    setMessage(
      action === "publish"
        ? "Published. Public pages will use this version on the next request."
        : action === "draft"
          ? "Draft saved."
          : action === "revert"
            ? "Reverted to the previous published version."
            : "Reset to the school defaults.",
    )
    router.refresh()
    return true
  }

  const previewFullPage = async () => {
    const saved = unsaved ? await send("draft", resolved as unknown as Record<string, unknown>) : true
    if (!saved) return
    window.open(`/system/customiser/preview?view=home`, "_blank", "noopener,noreferrer")
  }

  const setAuto = (key: ColourAutoKey, auto: boolean) => {
    setDocument((current) =>
      resolveAutoColours({
        ...current,
        theme: { ...current.theme, colourAuto: { ...current.theme.colourAuto, [key]: auto } },
      }),
    )
  }

  const setManualColour = (key: ColourAutoKey, value: string) => {
    setDocument((current) => ({
      ...current,
      theme: {
        ...current.theme,
        [key]: value,
        colourAuto: { ...current.theme.colourAuto, [key]: false },
      },
    }))
  }

  const setIdentityImage = (key: "logoSrc" | "faviconSrc", src: string) =>
    setDocument((current) => ({ ...current, identity: { ...current.identity, [key]: src } }))

  const setSlideImage = (index: number, image: string) =>
    setDocument((current) => ({
      ...current,
      home: {
        ...current.home,
        slides: current.home.slides.map((slide, slideIndex) => (slideIndex === index ? { ...slide, image } : slide)),
      },
    }))

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(22rem,28rem)]">
      <div>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {unsaved ? <p className="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-900">Unsaved changes</p> : null}
          <button type="button" className="min-h-11 rounded-lg border border-[var(--color-border)] px-3 text-sm font-semibold xl:hidden" onClick={() => setPreviewOpen((open) => !open)}>
            {previewOpen ? "Hide preview" : "Show preview"}
          </button>
        </div>
        {previewOpen ? (
          <div className="mb-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 xl:hidden">
            <CustomiserPreview document={resolved} publishedName={publishedName} publishedVersion={publishedVersion} unsaved={unsaved} onJump={jumpTo} onPreviewFullPage={() => void previewFullPage()} />
          </div>
        ) : null}
        <div className="ui-tabs mb-4" role="tablist" aria-label="Customiser sections">
          {TABS.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={tab === item}
              className="ui-tab"
              onClick={() => setTab(item)}
            >
              {item}
            </button>
          ))}
        </div>
        {message ? <Alert tone="success">{message}</Alert> : null}
        {error ? <Alert tone="error">{error}</Alert> : null}
        {liveWarnings.map((warning) => (
          <Alert key={warning} tone="error">{warning}</Alert>
        ))}
        {contrastRatio(document.theme.headerText, document.theme.headerBackground) < 4.5 ? (
          <Alert tone="error">Header text will be hard to read on the header background.</Alert>
        ) : null}
        {contrastRatio(document.theme.headerActiveText, document.theme.headerBackground) < 4.5 ? (
          <Alert tone="error">The active menu text will be hard to read on the header background.</Alert>
        ) : null}
        {contrastRatio(document.theme.headerButtonText, document.theme.headerButtonBackground) < 4.5 ? (
          <Alert tone="error">The Login button text will be hard to read on its background.</Alert>
        ) : null}
        {contrastRatio("#FFFFFF", document.theme.primary) < 4.5 ? (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900">
            <span>White text will be hard to read on this primary colour. Try a darker shade.</span>
            <Button
              type="button"
              variant="secondary"
              onClick={() =>
                setDocument({
                  ...document,
                  theme: { ...document.theme, primary: suggestDarkerHex(document.theme.primary) },
                })
              }
            >
              Use darker primary shade
            </Button>
          </div>
        ) : null}
        {contrastRatio("#FFFFFF", document.theme.sidebar) < 4.5 ? (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900">
            <span>White text will be hard to read on this sidebar colour. Try a darker shade.</span>
            <Button
              type="button"
              variant="secondary"
              onClick={() =>
                setDocument({
                  ...document,
                  theme: { ...document.theme, sidebar: suggestDarkerHex(document.theme.sidebar) },
                })
              }
            >
              Use darker sidebar shade
            </Button>
          </div>
        ) : null}

        {tab === "Identity" ? (
          <div className="grid gap-4 md:grid-cols-2">
            <Field id="schoolName" label="University name">
              <Input id="schoolName" value={document.identity.schoolName} onChange={(event) => setDocument({ ...document, identity: { ...document.identity, schoolName: event.target.value } })} />
            </Field>
            <Field id="centreName" label="Centre name">
              <Input id="centreName" value={document.identity.centreName} onChange={(event) => setDocument({ ...document, identity: { ...document.identity, centreName: event.target.value } })} />
            </Field>
            <Field id="shortName" label="Short name">
              <Input id="shortName" value={document.identity.shortName} onChange={(event) => setDocument({ ...document, identity: { ...document.identity, shortName: event.target.value } })} />
            </Field>
            <Field id="tagline" label="Tagline">
              <Input id="tagline" value={document.identity.tagline} onChange={(event) => setDocument({ ...document, identity: { ...document.identity, tagline: event.target.value } })} />
            </Field>
            <Field id="supportEmail" label="Support email">
              <Input id="supportEmail" value={document.identity.supportEmail} onChange={(event) => setDocument({ ...document, identity: { ...document.identity, supportEmail: event.target.value } })} />
            </Field>
            <Field id="phone" label="Phone">
              <Input id="phone" value={document.identity.phone} onChange={(event) => setDocument({ ...document, identity: { ...document.identity, phone: event.target.value } })} />
            </Field>
            <Field id="address" label="Address">
              <Input id="address" value={document.identity.address} onChange={(event) => setDocument({ ...document, identity: { ...document.identity, address: event.target.value } })} />
            </Field>
            <Field id="officeHours" label="Office hours" hint="Shown in the footer. Leave blank to hide.">
              <Input id="officeHours" value={document.identity.officeHours} onChange={(event) => setDocument({ ...document, identity: { ...document.identity, officeHours: event.target.value } })} />
            </Field>
            <div>
              <p className="mb-2 text-sm font-medium text-[var(--color-foreground)]">Social links</p>
              <p className="mb-2 type-help">Leave the list empty to hide social links in the footer. Each link must start with https://.</p>
              <div className="space-y-2">
                {document.identity.socialLinks.map((link, index) => (
                  <div key={`${link.href}-${index}`} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                    <Input
                      aria-label={`Social label ${index + 1}`}
                      value={link.label}
                      onChange={(event) => {
                        const socialLinks = document.identity.socialLinks.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, label: event.target.value } : item,
                        )
                        setDocument({ ...document, identity: { ...document.identity, socialLinks } })
                      }}
                    />
                    <Input
                      aria-label={`Social address ${index + 1}`}
                      value={link.href}
                      onChange={(event) => {
                        const socialLinks = document.identity.socialLinks.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, href: event.target.value } : item,
                        )
                        setDocument({ ...document, identity: { ...document.identity, socialLinks } })
                      }}
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() =>
                        setDocument({
                          ...document,
                          identity: {
                            ...document.identity,
                            socialLinks: document.identity.socialLinks.filter((_, itemIndex) => itemIndex !== index),
                          },
                        })
                      }
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
              <Button
                type="button"
                variant="secondary"
                className="mt-2"
                onClick={() =>
                  setDocument({
                    ...document,
                    identity: {
                      ...document.identity,
                      socialLinks: [...document.identity.socialLinks, { label: "Website", href: "https://" }],
                    },
                  })
                }
              >
                Add social link
              </Button>
            </div>
            <label className="flex min-h-11 items-center gap-2 text-sm text-[var(--color-foreground)]">
              <input
                type="checkbox"
                checked={document.identity.footerLogoBadge}
                onChange={(event) =>
                  setDocument({ ...document, identity: { ...document.identity, footerLogoBadge: event.target.checked } })
                }
              />
              Light badge behind the footer logo
            </label>
            <ImageUpload
              label="Logo"
              help="Shown in the site header, on the sign-in pages and in the dashboard sidebar. A PNG with a clear background works best."
              slot="logo"
              src={document.identity.logoSrc}
              isDefault={!logo}
              defaultText="No logo uploaded. The header shows the short name instead."
              defaultPreview={
                <span className="px-2 text-center text-xs font-black text-[var(--color-foreground)]">{document.identity.shortName}</span>
              }
              onChange={(src) => setIdentityImage("logoSrc", src)}
              onRemove={() => setIdentityImage("logoSrc", DEFAULTS.identity.logoSrc)}
            />
            <Field id="logoStyle" label="Logo style">
              <select
                id="logoStyle"
                className="min-h-11 w-full rounded border border-[var(--color-border)] px-3"
                value={document.identity.logoStyle}
                onChange={(event) =>
                  setDocument({
                    ...document,
                    identity: { ...document.identity, logoStyle: event.target.value as "plain" | "rounded" | "circle" },
                  })
                }
              >
                <option value="plain">Plain</option>
                <option value="rounded">Rounded square</option>
                <option value="circle">Circle badge</option>
              </select>
            </Field>
            <label className="flex min-h-11 items-center gap-2 text-sm text-[var(--color-foreground)]">
              <input
                type="checkbox"
                checked={document.identity.showCentreName}
                onChange={(event) =>
                  setDocument({ ...document, identity: { ...document.identity, showCentreName: event.target.checked } })
                }
              />
              Show centre name beside logo
            </label>
            <ImageUpload
              label="Browser tab icon"
              help="Optional. Leave this empty to use the logo, or a monogram of the short name when no logo is set."
              slot="favicon"
              src={document.identity.faviconSrc || "/favicon.ico"}
              isDefault={!document.identity.faviconSrc}
              defaultText="No custom favicon uploaded. The site uses the logo, or a monogram of the short name."
              onChange={(src) => setIdentityImage("faviconSrc", src)}
              onRemove={() => setIdentityImage("faviconSrc", "")}
            />
            <label className="flex min-h-11 items-center gap-2 text-sm text-[var(--color-foreground)]">
              <input
                type="checkbox"
                checked={document.identity.useLogoAsFavicon}
                onChange={(event) =>
                  setDocument({ ...document, identity: { ...document.identity, useLogoAsFavicon: event.target.checked } })
                }
              />
              Use logo as favicon
            </label>
            <Field id="faviconBackground" label="Favicon background">
              <label className="mb-2 flex min-h-11 items-center gap-2 text-sm text-[var(--color-foreground)]">
                <input
                  type="checkbox"
                  checked={document.identity.faviconBackground === "transparent"}
                  onChange={(event) =>
                    setDocument({
                      ...document,
                      identity: {
                        ...document.identity,
                        faviconBackground: event.target.checked ? "transparent" : document.theme.primary,
                      },
                    })
                  }
                />
                Transparent background
              </label>
              {document.identity.faviconBackground === "transparent" ? null : (
                <div className="flex gap-2">
                  <input
                    aria-label="Favicon background colour picker"
                    type="color"
                    value={document.identity.faviconBackground}
                    onChange={(event) =>
                      setDocument({ ...document, identity: { ...document.identity, faviconBackground: event.target.value } })
                    }
                    className="h-11 w-14 rounded border border-[var(--color-border)]"
                  />
                  <Input
                    id="faviconBackground"
                    value={document.identity.faviconBackground}
                    onChange={(event) =>
                      setDocument({ ...document, identity: { ...document.identity, faviconBackground: event.target.value } })
                    }
                  />
                </div>
              )}
            </Field>
          </div>
        ) : null}

        {tab === "Theme" ? (
          <div className="space-y-6">
            <div>
              <p className="mb-2 text-sm font-semibold text-[var(--color-foreground)]">Ready-made colour themes</p>
              <div className="flex flex-wrap gap-2">
                {THEME_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() =>
                      setDocument({
                        ...document,
                        theme: {
                          ...document.theme,
                          primary: preset.primary,
                          primaryDark: preset.primaryDark,
                          accent: preset.accent,
                          sidebar: preset.sidebar,
                          navy: preset.sidebar,
                          footer: preset.footer,
                          footerMuted: preset.footerMuted,
                          heading: preset.heading,
                          text: preset.text,
                          background: preset.background,
                          headerBackground: preset.primary,
                          colourAuto: defaultColourAuto(),
                        },
                      })
                    }
                    className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-1.5 text-sm font-medium text-[var(--color-heading)] hover:bg-[var(--color-muted)]"
                  >
                  <span className="h-4 w-4 rounded-full border border-black/10" style={{ background: preset.primary }} />
                  <span className="h-4 w-4 rounded-full border border-black/10" style={{ background: preset.accent }} />
                  {preset.name}
                </button>
              ))}
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {(
                [
                  ["primaryDark", "Primary dark"],
                  ["headerBackground", "Header background"],
                  ["headerText", "Header text"],
                  ["headerHoverBackground", "Menu hover underline"],
                  ["headerHoverText", "Menu hover text"],
                  ["headerActiveBackground", "Menu active underline"],
                  ["headerActiveText", "Menu active text"],
                  ["headerButtonBackground", "Login button background"],
                  ["headerButtonText", "Login button text"],
                  ["buttonHover", "Button hover"],
                  ["focusRing", "Focus ring"],
                  ["link", "Links"],
                  ["bannerBackground", "Page banner"],
                  ["bannerText", "Page banner text"],
                  ["footerHeading", "Footer headings"],
                ] as const
              ).map(([key, label]) => (
                <AutoColourField
                  key={key}
                  id={key}
                  label={label}
                  value={resolved.theme[key]}
                  auto={document.theme.colourAuto[key]}
                  onAuto={(auto) => setAuto(key, auto)}
                  onValue={(value) => setManualColour(key, value)}
                />
              ))}
              {(
                [
                  ["primary", "Primary"],
                  ["accent", "Accent"],
                  ["heading", "Headings"],
                  ["text", "Body text"],
                  ["background", "Page background"],
                  ["sidebar", "Dashboard sidebar"],
                  ["footer", "Footer background"],
                  ["footerMuted", "Footer text"],
                ] as const
              ).map(([key, label]) => (
                <Field key={key} id={key} label={label}>
                  <div className="flex gap-2">
                    <input
                      aria-label={`${label} colour picker`}
                      type="color"
                      value={document.theme[key]}
                      onChange={(event) => {
                        const value = event.target.value
                        setDocument({
                          ...document,
                          theme: {
                            ...document.theme,
                            [key]: value,
                            ...(key === "sidebar" ? { navy: value } : {}),
                          },
                        })
                      }}
                      className="h-11 w-14 rounded border border-[var(--color-border)]"
                    />
                    <Input
                      id={key}
                      value={document.theme[key]}
                      onChange={(event) => {
                        const value = event.target.value
                        setDocument({
                          ...document,
                          theme: {
                            ...document.theme,
                            [key]: value,
                            ...(key === "sidebar" ? { navy: value } : {}),
                          },
                        })
                      }}
                    />
                  </div>
                </Field>
              ))}
              <Field id="fontFamily" label="Font family">
                <select
                  id="fontFamily"
                  className="min-h-11 w-full rounded border border-[var(--color-border)] px-3"
                  value={document.theme.fontFamily}
                  onChange={(event) => setDocument({ ...document, theme: { ...document.theme, fontFamily: event.target.value } })}
                >
                  {SAFE_FONTS.map((font) => (
                    <option key={font} value={font}>{font}</option>
                  ))}
                </select>
              </Field>
              <label className="flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  checked={document.theme.darkMode}
                  onChange={(event) => setDocument({ ...document, theme: { ...document.theme, darkMode: event.target.checked } })}
                />
                Dark mode
              </label>
            </div>
            <details className="rounded-xl border border-[var(--color-border)] bg-[var(--color-muted)] p-4">
              <summary className="cursor-pointer text-sm font-semibold text-[var(--color-foreground)]">Advanced styling (corner radius &amp; custom CSS)</summary>
              <div className="mt-4 grid gap-4">
                <Field id="radius" label="Corner roundness (e.g. 0.75rem)">
                  <Input id="radius" value={document.theme.radius} onChange={(event) => setDocument({ ...document, theme: { ...document.theme, radius: event.target.value } })} />
                </Field>
                <Field id="customCss" label="Custom CSS">
                  <Textarea id="customCss" value={document.theme.customCss} onChange={(event) => setDocument({ ...document, theme: { ...document.theme, customCss: event.target.value } })} />
                </Field>
              </div>
            </details>
          </div>
        ) : null}

        {tab === "Home" ? (
          <div className="space-y-4">
            {document.home.slides.map((slide, index) => (
              <fieldset key={index} className="min-w-0 space-y-4 rounded-xl border border-[var(--color-border)] p-4">
                <legend className="px-2 font-semibold">Slide {index + 1}</legend>
                <Field id={`slide-eyebrow-${index}`} label="Eyebrow">
                  <Input id={`slide-eyebrow-${index}`} value={slide.eyebrow} onChange={(event) => {
                    const slides = document.home.slides.map((item, itemIndex) => itemIndex === index ? { ...item, eyebrow: event.target.value } : item)
                    setDocument({ ...document, home: { ...document.home, slides } })
                  }} />
                </Field>
                <Field id={`slide-title-${index}`} label="Headline">
                  <Input id={`slide-title-${index}`} value={slide.title} onChange={(event) => {
                    const slides = document.home.slides.map((item, itemIndex) => itemIndex === index ? { ...item, title: event.target.value } : item)
                    setDocument({ ...document, home: { ...document.home, slides } })
                  }} />
                </Field>
                <Field id={`slide-subtitle-${index}`} label="Subtitle">
                  <Input id={`slide-subtitle-${index}`} value={slide.subtitle} onChange={(event) => {
                    const slides = document.home.slides.map((item, itemIndex) => itemIndex === index ? { ...item, subtitle: event.target.value } : item)
                    setDocument({ ...document, home: { ...document.home, slides } })
                  }} />
                </Field>
                <Field id={`slide-body-${index}`} label="Subtext">
                  <Textarea id={`slide-body-${index}`} value={slide.body} onChange={(event) => {
                    const slides = document.home.slides.map((item, itemIndex) => itemIndex === index ? { ...item, body: event.target.value } : item)
                    setDocument({ ...document, home: { ...document.home, slides } })
                  }} />
                </Field>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field id={`slide-primary-label-${index}`} label="Primary button label">
                    <Input id={`slide-primary-label-${index}`} value={slide.primary.label} onChange={(event) => {
                      const slides = document.home.slides.map((item, itemIndex) => itemIndex === index ? { ...item, primary: { ...item.primary, label: event.target.value } } : item)
                      setDocument({ ...document, home: { ...document.home, slides } })
                    }} />
                  </Field>
                  <Field id={`slide-primary-href-${index}`} label="Primary button link" hint="Use a site path such as /about, or an https:// address.">
                    <Input id={`slide-primary-href-${index}`} value={slide.primary.href} onChange={(event) => {
                      const slides = document.home.slides.map((item, itemIndex) => itemIndex === index ? { ...item, primary: { ...item.primary, href: event.target.value } } : item)
                      setDocument({ ...document, home: { ...document.home, slides } })
                    }} />
                  </Field>
                  <Field id={`slide-secondary-label-${index}`} label="Secondary button label">
                    <Input id={`slide-secondary-label-${index}`} value={slide.secondary.label} onChange={(event) => {
                      const slides = document.home.slides.map((item, itemIndex) => itemIndex === index ? { ...item, secondary: { ...item.secondary, label: event.target.value } } : item)
                      setDocument({ ...document, home: { ...document.home, slides } })
                    }} />
                  </Field>
                  <Field id={`slide-secondary-href-${index}`} label="Secondary button link" hint="Use a site path such as /opportunities, or an https:// address.">
                    <Input id={`slide-secondary-href-${index}`} value={slide.secondary.href} onChange={(event) => {
                      const slides = document.home.slides.map((item, itemIndex) => itemIndex === index ? { ...item, secondary: { ...item.secondary, href: event.target.value } } : item)
                      setDocument({ ...document, home: { ...document.home, slides } })
                    }} />
                  </Field>
                </div>
                <ImageUpload
                  label={`Slide ${index + 1} image`}
                  help="A wide photo works best because it fills the top of the homepage."
                  slot={`hero-${index + 1}`}
                  src={slide.image}
                  isDefault={slide.image === defaultSlideImage(index)}
                  defaultText="The school's default photo is in use."
                  wide
                  onChange={(src) => setSlideImage(index, src)}
                  onRemove={() => setSlideImage(index, defaultSlideImage(index))}
                />
              </fieldset>
            ))}
            <Field id="sectionOrder" label="Home section order">
              <Input
                id="sectionOrder"
                value={document.home.sectionOrder.join(", ")}
                onChange={(event) => setDocument({
                  ...document,
                  home: {
                    ...document.home,
                    sectionOrder: event.target.value.split(",").map((item) => item.trim()).filter(Boolean) as OverlayDocument["home"]["sectionOrder"],
                  },
                })}
              />
            </Field>
            <div className="grid gap-2 md:grid-cols-2">
              {HOME_SECTIONS.map((section) => (
                <label key={section} className="flex min-h-11 items-center gap-2">
                  <input
                    type="checkbox"
                    checked={!document.home.hiddenSections.includes(section)}
                    onChange={(event) => {
                      const hiddenSections = event.target.checked
                        ? document.home.hiddenSections.filter((item) => item !== section)
                        : [...document.home.hiddenSections, section]
                      setDocument({ ...document, home: { ...document.home, hiddenSections } })
                    }}
                  />
                  Show {section}
                </label>
              ))}
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Field id="featuresEyebrow" label="Features eyebrow">
                <Input id="featuresEyebrow" value={document.home.featuresEyebrow} onChange={(event) => setDocument({ ...document, home: { ...document.home, featuresEyebrow: event.target.value } })} />
              </Field>
              <Field id="featuresTitle" label="Features title">
                <Input id="featuresTitle" value={document.home.featuresTitle} onChange={(event) => setDocument({ ...document, home: { ...document.home, featuresTitle: event.target.value } })} />
              </Field>
              <Field id="aboutEyebrow" label="About eyebrow">
                <Input id="aboutEyebrow" value={document.home.aboutEyebrow} onChange={(event) => setDocument({ ...document, home: { ...document.home, aboutEyebrow: event.target.value } })} />
              </Field>
              <Field id="aboutTitle" label="About title">
                <Input id="aboutTitle" value={document.home.aboutTitle} onChange={(event) => setDocument({ ...document, home: { ...document.home, aboutTitle: event.target.value } })} />
              </Field>
              <ImageUpload
                label="About section image"
                help="This photo sits beside the homepage about text. It is stored as a brand image."
                slot="about"
                src={document.home.aboutImage || "/images/hero-bg.jpg"}
                isDefault={!document.home.aboutImage || document.home.aboutImage === "/images/hero-bg.jpg"}
                defaultText="The default about photo is in use."
                wide
                onChange={(src) => setDocument({ ...document, home: { ...document.home, aboutImage: src } })}
                onRemove={() => setDocument({ ...document, home: { ...document.home, aboutImage: "/images/hero-bg.jpg" } })}
              />
              <Field id="buildingCaption" label="Building caption">
                <Input id="buildingCaption" value={document.home.buildingCaption} onChange={(event) => setDocument({ ...document, home: { ...document.home, buildingCaption: event.target.value } })} />
              </Field>
              <Field id="visionTitle" label="Vision heading">
                <Input id="visionTitle" value={document.home.visionTitle} onChange={(event) => setDocument({ ...document, home: { ...document.home, visionTitle: event.target.value } })} />
              </Field>
              <Field id="missionTitle" label="Mission heading">
                <Input id="missionTitle" value={document.home.missionTitle} onChange={(event) => setDocument({ ...document, home: { ...document.home, missionTitle: event.target.value } })} />
              </Field>
              <Field id="opportunitiesEyebrow" label="Opportunities eyebrow">
                <Input id="opportunitiesEyebrow" value={document.home.opportunitiesEyebrow} onChange={(event) => setDocument({ ...document, home: { ...document.home, opportunitiesEyebrow: event.target.value } })} />
              </Field>
              <Field id="opportunitiesTitle" label="Opportunities title">
                <Input id="opportunitiesTitle" value={document.home.opportunitiesTitle} onChange={(event) => setDocument({ ...document, home: { ...document.home, opportunitiesTitle: event.target.value } })} />
              </Field>
              <Field id="eventsEyebrow" label="Events eyebrow">
                <Input id="eventsEyebrow" value={document.home.eventsEyebrow} onChange={(event) => setDocument({ ...document, home: { ...document.home, eventsEyebrow: event.target.value } })} />
              </Field>
              <Field id="eventsTitle" label="Events title">
                <Input id="eventsTitle" value={document.home.eventsTitle} onChange={(event) => setDocument({ ...document, home: { ...document.home, eventsTitle: event.target.value } })} />
              </Field>
              <Field id="testimonialsEyebrow" label="Testimonials eyebrow">
                <Input id="testimonialsEyebrow" value={document.home.testimonialsEyebrow} onChange={(event) => setDocument({ ...document, home: { ...document.home, testimonialsEyebrow: event.target.value } })} />
              </Field>
              <Field id="testimonialsTitle" label="Testimonials title">
                <Input id="testimonialsTitle" value={document.home.testimonialsTitle} onChange={(event) => setDocument({ ...document, home: { ...document.home, testimonialsTitle: event.target.value } })} />
              </Field>
              <Field id="bookingEyebrow" label="Booking eyebrow">
                <Input id="bookingEyebrow" value={document.home.bookingEyebrow} onChange={(event) => setDocument({ ...document, home: { ...document.home, bookingEyebrow: event.target.value } })} />
              </Field>
              <Field id="bookingTitle" label="Booking title">
                <Input id="bookingTitle" value={document.home.bookingTitle} onChange={(event) => setDocument({ ...document, home: { ...document.home, bookingTitle: event.target.value } })} />
              </Field>
            </div>
            <Field id="bookingBody" label="Booking text">
              <Textarea id="bookingBody" value={document.home.bookingBody} onChange={(event) => setDocument({ ...document, home: { ...document.home, bookingBody: event.target.value } })} />
            </Field>
            <fieldset className="space-y-3 rounded-xl border border-[var(--color-border)] p-4">
              <legend className="px-2 font-semibold">Feature cards</legend>
              {document.home.features.map((feature, index) => (
                <div key={index} className="grid gap-2">
                  <Input
                    aria-label={`Feature ${index + 1} title`}
                    value={feature.title}
                    onChange={(event) => {
                      const features = document.home.features.map((row, rowIndex) =>
                        rowIndex === index ? { ...row, title: event.target.value } : row,
                      )
                      setDocument({ ...document, home: { ...document.home, features } })
                    }}
                  />
                  <select
                    aria-label={`Feature ${index + 1} icon`}
                    className="min-h-11 rounded-[var(--radius)] border border-[var(--color-border)] px-3"
                    value={feature.icon ?? "users"}
                    onChange={(event) => {
                      const features = document.home.features.map((row, rowIndex) =>
                        rowIndex === index ? { ...row, icon: event.target.value } : row,
                      )
                      setDocument({ ...document, home: { ...document.home, features } })
                    }}
                  >
                    <option value="messages">Counselling</option>
                    <option value="file">Documents</option>
                    <option value="briefcase">Opportunities</option>
                    <option value="users">People</option>
                    <option value="calendar">Events</option>
                    <option value="book">Resources</option>
                    <option value="check">Ready</option>
                  </select>
                  <Textarea
                    aria-label={`Feature ${index + 1} body`}
                    value={feature.body}
                    onChange={(event) => {
                      const features = document.home.features.map((row, rowIndex) =>
                        rowIndex === index ? { ...row, body: event.target.value } : row,
                      )
                      setDocument({ ...document, home: { ...document.home, features } })
                    }}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() =>
                      setDocument({
                        ...document,
                        home: {
                          ...document.home,
                          features: document.home.features.filter((_, rowIndex) => rowIndex !== index),
                        },
                      })
                    }
                  >
                    Remove feature
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="secondary"
                onClick={() =>
                  setDocument({
                    ...document,
                    home: {
                      ...document.home,
                      features: [...document.home.features, { title: "New feature", body: "Describe this service.", icon: "users" }],
                    },
                  })
                }
              >
                Add feature
              </Button>
            </fieldset>
            <Field id="vision" label="Vision">
              <Textarea id="vision" value={document.home.vision} onChange={(event) => setDocument({ ...document, home: { ...document.home, vision: event.target.value } })} />
            </Field>
            <Field id="mission" label="Mission">
              <Textarea id="mission" value={document.home.mission} onChange={(event) => setDocument({ ...document, home: { ...document.home, mission: event.target.value } })} />
            </Field>
            <fieldset className="space-y-3 rounded-xl border border-[var(--color-border)] p-4">
              <legend className="px-2 font-semibold">Testimonials</legend>
              {document.home.testimonials.map((item, index) => (
                <div key={index} className="grid gap-2">
                  <Input
                    aria-label={`Testimonial ${index + 1} text`}
                    value={item.text}
                    onChange={(event) => {
                      const testimonials = document.home.testimonials.map((row, rowIndex) =>
                        rowIndex === index ? { ...row, text: event.target.value } : row,
                      )
                      setDocument({ ...document, home: { ...document.home, testimonials } })
                    }}
                  />
                  <Input
                    aria-label={`Testimonial ${index + 1} author`}
                    value={item.author}
                    onChange={(event) => {
                      const testimonials = document.home.testimonials.map((row, rowIndex) =>
                        rowIndex === index ? { ...row, author: event.target.value } : row,
                      )
                      setDocument({ ...document, home: { ...document.home, testimonials } })
                    }}
                  />
                  <Input
                    aria-label={`Testimonial ${index + 1} department`}
                    value={item.dept}
                    onChange={(event) => {
                      const testimonials = document.home.testimonials.map((row, rowIndex) =>
                        rowIndex === index ? { ...row, dept: event.target.value } : row,
                      )
                      setDocument({ ...document, home: { ...document.home, testimonials } })
                    }}
                  />
                  <Input
                    aria-label={`Testimonial ${index + 1} initials`}
                    value={item.initials}
                    maxLength={4}
                    onChange={(event) => {
                      const testimonials = document.home.testimonials.map((row, rowIndex) =>
                        rowIndex === index ? { ...row, initials: event.target.value } : row,
                      )
                      setDocument({ ...document, home: { ...document.home, testimonials } })
                    }}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() =>
                      setDocument({
                        ...document,
                        home: {
                          ...document.home,
                          testimonials: document.home.testimonials.filter((_, rowIndex) => rowIndex !== index),
                        },
                      })
                    }
                  >
                    Remove testimonial
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="secondary"
                onClick={() =>
                  setDocument({
                    ...document,
                    home: {
                      ...document.home,
                      testimonials: [...document.home.testimonials, { text: "New testimonial", author: "Name", dept: "Department", initials: "NA" }],
                    },
                  })
                }
              >
                Add testimonial
              </Button>
            </fieldset>
          </div>
        ) : null}

        {tab === "Pages" ? (
          <div className="grid gap-4">
            <Field id="aboutIntro" label="About text">
              <Textarea id="aboutIntro" value={document.pages.aboutIntro} onChange={(event) => setDocument({ ...document, pages: { ...document.pages, aboutIntro: event.target.value } })} />
            </Field>
            <fieldset className="space-y-3 rounded-xl border border-[var(--color-border)] p-4">
              <legend className="px-2 font-semibold">Our Team</legend>
              {(document.pages.aboutTeam ?? []).map((member, index) => (
                <div key={index} className="space-y-2 rounded-lg border border-[var(--color-border)] p-3">
                  <div className="grid gap-2 md:grid-cols-2">
                    <Input
                      aria-label={`Team member ${index + 1} name`}
                      value={member.name}
                      onChange={(event) => {
                        const aboutTeam = (document.pages.aboutTeam ?? []).map((row, rowIndex) =>
                          rowIndex === index ? { ...row, name: event.target.value } : row,
                        )
                        setDocument({ ...document, pages: { ...document.pages, aboutTeam } })
                      }}
                    />
                    <Input
                      aria-label={`Team member ${index + 1} role`}
                      value={member.role}
                      onChange={(event) => {
                        const aboutTeam = (document.pages.aboutTeam ?? []).map((row, rowIndex) =>
                          rowIndex === index ? { ...row, role: event.target.value } : row,
                        )
                        setDocument({ ...document, pages: { ...document.pages, aboutTeam } })
                      }}
                    />
                  </div>
                  {index < 12 ? (
                    <ImageUpload
                      label={`Team member ${index + 1} photo`}
                      help="A square portrait works best on the About page."
                      slot={`team-${index + 1}`}
                      src={member.photo || ""}
                      isDefault={!member.photo}
                      defaultText="No photo uploaded. The About page shows the name and role only."
                      defaultPreview={
                        <span className="px-2 text-center text-xs font-semibold text-[var(--color-foreground)]">
                          {member.name.slice(0, 2).toUpperCase() || "NA"}
                        </span>
                      }
                      onChange={(src) => {
                        const aboutTeam = (document.pages.aboutTeam ?? []).map((row, rowIndex) =>
                          rowIndex === index ? { ...row, photo: src } : row,
                        )
                        setDocument({ ...document, pages: { ...document.pages, aboutTeam } })
                      }}
                      onRemove={() => {
                        const aboutTeam = (document.pages.aboutTeam ?? []).map((row, rowIndex) =>
                          rowIndex === index ? { ...row, photo: "" } : row,
                        )
                        setDocument({ ...document, pages: { ...document.pages, aboutTeam } })
                      }}
                    />
                  ) : (
                    <p className="type-help">Photo upload is available for the first 12 team members.</p>
                  )}
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() =>
                      setDocument({
                        ...document,
                        pages: {
                          ...document.pages,
                          aboutTeam: (document.pages.aboutTeam ?? []).filter((_, rowIndex) => rowIndex !== index),
                        },
                      })
                    }
                  >
                    Remove
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="secondary"
                onClick={() =>
                  setDocument({
                    ...document,
                    pages: {
                      ...document.pages,
                      aboutTeam: [...(document.pages.aboutTeam ?? []), { name: "Name", role: "Role", photo: "" }],
                    },
                  })
                }
              >
                Add team member
              </Button>
            </fieldset>
            <Field id="contactIntro" label="Contact text">
              <Textarea id="contactIntro" value={document.pages.contactIntro} onChange={(event) => setDocument({ ...document, pages: { ...document.pages, contactIntro: event.target.value } })} />
            </Field>
            <Field id="faqTitle" label="FAQ title">
              <Input id="faqTitle" value={document.pages.faqTitle} onChange={(event) => setDocument({ ...document, pages: { ...document.pages, faqTitle: event.target.value } })} />
            </Field>
            <Field id="faqIntro" label="FAQ intro">
              <Textarea id="faqIntro" value={document.pages.faqIntro} onChange={(event) => setDocument({ ...document, pages: { ...document.pages, faqIntro: event.target.value } })} />
            </Field>
            <fieldset className="space-y-3 rounded-xl border border-[var(--color-border)] p-4">
              <legend className="px-2 font-semibold">FAQ items</legend>
              {(document.pages.faqItems ?? []).map((item, index) => (
                <div key={index} className="grid gap-2">
                  <Input
                    aria-label={`FAQ ${index + 1} question`}
                    value={item.question}
                    onChange={(event) => {
                      const faqItems = (document.pages.faqItems ?? []).map((row, rowIndex) =>
                        rowIndex === index ? { ...row, question: event.target.value } : row,
                      )
                      setDocument({ ...document, pages: { ...document.pages, faqItems } })
                    }}
                  />
                  <Textarea
                    aria-label={`FAQ ${index + 1} answer`}
                    value={item.answer}
                    onChange={(event) => {
                      const faqItems = (document.pages.faqItems ?? []).map((row, rowIndex) =>
                        rowIndex === index ? { ...row, answer: event.target.value } : row,
                      )
                      setDocument({ ...document, pages: { ...document.pages, faqItems } })
                    }}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() =>
                      setDocument({
                        ...document,
                        pages: {
                          ...document.pages,
                          faqItems: (document.pages.faqItems ?? []).filter((_, rowIndex) => rowIndex !== index),
                        },
                      })
                    }
                  >
                    Remove question
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="secondary"
                onClick={() =>
                  setDocument({
                    ...document,
                    pages: {
                      ...document.pages,
                      faqItems: [...(document.pages.faqItems ?? []), { question: "New question", answer: "Answer" }],
                    },
                  })
                }
              >
                Add question
              </Button>
            </fieldset>
            <fieldset className="space-y-3 rounded-xl border border-[var(--color-border)] p-4">
              <legend className="px-2 font-semibold">Page banners</legend>
              {Object.entries(document.pages.banners ?? {}).map(([key, banner]) => (
                <div key={key} className="grid gap-2 md:grid-cols-2">
                  <Field id={`banner-${key}-title`} label={`${key} banner title`}>
                    <Input
                      id={`banner-${key}-title`}
                      value={banner.title}
                      onChange={(event) =>
                        setDocument({
                          ...document,
                          pages: {
                            ...document.pages,
                            banners: {
                              ...document.pages.banners,
                              [key]: { ...banner, title: event.target.value },
                            },
                          },
                        })
                      }
                    />
                  </Field>
                  <Field id={`banner-${key}-crumb`} label={`${key} breadcrumb`}>
                    <Input
                      id={`banner-${key}-crumb`}
                      value={banner.crumb}
                      onChange={(event) =>
                        setDocument({
                          ...document,
                          pages: {
                            ...document.pages,
                            banners: {
                              ...document.pages.banners,
                              [key]: { ...banner, crumb: event.target.value },
                            },
                          },
                        })
                      }
                    />
                  </Field>
                </div>
              ))}
            </fieldset>
            <Field id="privacyBody" label="Privacy page">
              <Textarea id="privacyBody" value={document.pages.privacyBody} onChange={(event) => setDocument({ ...document, pages: { ...document.pages, privacyBody: event.target.value } })} />
            </Field>
            <Field id="termsBody" label="Terms page">
              <Textarea id="termsBody" value={document.pages.termsBody} onChange={(event) => setDocument({ ...document, pages: { ...document.pages, termsBody: event.target.value } })} />
            </Field>
            <Field id="footerText" label="Footer text">
              <Textarea id="footerText" value={document.pages.footerText} onChange={(event) => setDocument({ ...document, pages: { ...document.pages, footerText: event.target.value } })} />
            </Field>
            <Field id="newsletterText" label="Newsletter text">
              <Input id="newsletterText" value={document.pages.newsletterText} onChange={(event) => setDocument({ ...document, pages: { ...document.pages, newsletterText: event.target.value } })} />
            </Field>
            <Field id="quickLinksLabel" label="Quick links heading">
              <Input id="quickLinksLabel" value={document.pages.quickLinksLabel} onChange={(event) => setDocument({ ...document, pages: { ...document.pages, quickLinksLabel: event.target.value } })} />
            </Field>
            <Field id="audienceLinksLabel" label="Student and employer links heading">
              <Input id="audienceLinksLabel" value={document.pages.audienceLinksLabel} onChange={(event) => setDocument({ ...document, pages: { ...document.pages, audienceLinksLabel: event.target.value } })} />
            </Field>
            <Field id="copyrightLine" label="Copyright line" hint="The year is added automatically. You can use {centreName}, {schoolName} and {shortName}.">
              <Input id="copyrightLine" value={document.pages.copyrightLine} onChange={(event) => setDocument({ ...document, pages: { ...document.pages, copyrightLine: event.target.value } })} />
            </Field>
            <Field id="designedBy" label="Designed by" hint="Leave blank to hide this line.">
              <Input id="designedBy" value={document.pages.designedBy} onChange={(event) => setDocument({ ...document, pages: { ...document.pages, designedBy: event.target.value } })} />
            </Field>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-[var(--color-foreground)]">Footer columns</legend>
              {(
                [
                  ["brand", "Brand"],
                  ["quickLinks", "Quick links"],
                  ["audience", "Students and employers"],
                  ["contact", "Contact"],
                  ["newsletter", "Newsletter"],
                  ["officeHours", "Office hours"],
                  ["socialLinks", "Social links"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex min-h-11 items-center gap-2 text-sm text-[var(--color-foreground)]">
                  <input
                    type="checkbox"
                    checked={document.pages.footerColumns[key]}
                    onChange={(event) =>
                      setDocument({
                        ...document,
                        pages: {
                          ...document.pages,
                          footerColumns: { ...document.pages.footerColumns, [key]: event.target.checked },
                        },
                      })
                    }
                  />
                  {label}
                </label>
              ))}
            </fieldset>
          </div>
        ) : null}

        {tab === "Navigation" ? (
          <div className="space-y-3">
            {document.nav.map((item, index) => (
              <div key={`${item.href}-${index}`} className="grid gap-2 md:grid-cols-2">
                <Input id={`nav-label-${index}`} value={item.label} aria-label={`Nav label ${index + 1}`} onChange={(event) => {
                  const nav = document.nav.map((entry, entryIndex) => entryIndex === index ? { ...entry, label: event.target.value } : entry)
                  setDocument({ ...document, nav })
                }} />
                <Input value={item.href} aria-label={`Nav link ${index + 1}`} onChange={(event) => {
                  const nav = document.nav.map((entry, entryIndex) => entryIndex === index ? { ...entry, href: event.target.value } : entry)
                  setDocument({ ...document, nav })
                }} />
              </div>
            ))}
            <Field id="emptyOpportunities" label="Opportunities empty state">
              <Input id="emptyOpportunities" value={document.emptyStates.opportunities} onChange={(event) => setDocument({ ...document, emptyStates: { ...document.emptyStates, opportunities: event.target.value } })} />
            </Field>
          </div>
        ) : null}

        {tab === "Labels" ? (
          <div className="space-y-6">
            <div>
              <p className="mb-3 text-sm font-semibold text-[var(--color-foreground)]">Role labels</p>
              <div className="mb-6 grid gap-4 md:grid-cols-2">
                {(Object.keys(document.campus.roleLabels) as Array<keyof typeof document.campus.roleLabels>).map((key) => (
                  <Field
                    key={key}
                    id={`role-${key}`}
                    label={
                      key === "casecAdmin"
                        ? "Centre administrator label"
                        : key === "systemAdmin"
                          ? "System administrator label"
                          : `${key[0].toUpperCase()}${key.slice(1)} label`
                    }
                  >
                    <Input
                      id={`role-${key}`}
                      value={document.campus.roleLabels[key]}
                      onChange={(event) =>
                        setDocument({
                          ...document,
                          campus: {
                            ...document.campus,
                            roleLabels: { ...document.campus.roleLabels, [key]: event.target.value },
                          },
                        })
                      }
                    />
                  </Field>
                ))}
              </div>
              <p className="mb-3 text-sm font-semibold text-[var(--color-foreground)]">Portal &amp; dashboard titles</p>
              <div className="grid gap-4 md:grid-cols-2">
                {(Object.keys(document.portalTitles) as Array<keyof typeof document.portalTitles>).map((role) => (
                  <Field key={`portal-${role}`} id={`portal-${role}`} label={`${role} portal title`}>
                    <Input
                      id={`portal-${role}`}
                      value={document.portalTitles[role]}
                      onChange={(event) =>
                        setDocument({
                          ...document,
                          portalTitles: { ...document.portalTitles, [role]: event.target.value },
                        })
                      }
                    />
                  </Field>
                ))}
                {(Object.keys(document.dashboardTitles) as Array<keyof typeof document.dashboardTitles>).map((role) => (
                  <Field key={`dash-${role}`} id={`dash-${role}`} label={`${role} dashboard heading`}>
                    <Input
                      id={`dash-${role}`}
                      value={document.dashboardTitles[role]}
                      onChange={(event) =>
                        setDocument({
                          ...document,
                          dashboardTitles: { ...document.dashboardTitles, [role]: event.target.value },
                        })
                      }
                    />
                  </Field>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-3 text-sm font-semibold text-[var(--color-foreground)]">Empty-page messages</p>
              <div className="grid gap-4 md:grid-cols-2">
                <Field id="emptyOpp" label="No opportunities message">
                  <Input
                    id="emptyOpp"
                    value={document.emptyStates.opportunities}
                    onChange={(event) => setDocument({ ...document, emptyStates: { ...document.emptyStates, opportunities: event.target.value } })}
                  />
                </Field>
                <Field id="emptyEvt" label="No events message">
                  <Input
                    id="emptyEvt"
                    value={document.emptyStates.events}
                    onChange={(event) => setDocument({ ...document, emptyStates: { ...document.emptyStates, events: event.target.value } })}
                  />
                </Field>
                <Field id="emptyRes" label="No resources message">
                  <Input
                    id="emptyRes"
                    value={document.emptyStates.resources}
                    onChange={(event) => setDocument({ ...document, emptyStates: { ...document.emptyStates, resources: event.target.value } })}
                  />
                </Field>
                <Field id="emptyRec" label="No recommendations message">
                  <Input
                    id="emptyRec"
                    value={document.emptyStates.recommendations}
                    onChange={(event) => setDocument({ ...document, emptyStates: { ...document.emptyStates, recommendations: event.target.value } })}
                  />
                </Field>
              </div>
            </div>
            <div>
              <p className="mb-3 text-sm font-semibold text-[var(--color-foreground)]">Sidebar labels</p>
              <div className="grid gap-4 md:grid-cols-2">
                {(Object.entries(document.sidebar) as Array<[keyof typeof document.sidebar, { href: string; label: string }[]]>).map(([role, items]) => (
                  <div key={role} className="rounded-lg border border-[var(--color-border)] p-3">
                    <p className="mb-2 text-xs font-bold uppercase text-[var(--color-muted-foreground)]">{role}</p>
                    <div className="space-y-2">
                      {items.map((item, idx) => (
                        <Input
                          key={`${item.href}-${idx}`}
                          aria-label={`${role} ${item.href}`}
                          value={item.label}
                          onChange={(event) => {
                            const updated = items.map((entry, i) => (i === idx ? { ...entry, label: event.target.value } : entry))
                            setDocument({
                              ...document,
                              sidebar: { ...document.sidebar, [role]: updated },
                            })
                          }}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {tab === "Profile" ? (
          <div className="grid gap-4">
            {(
              [
                ["completeTitle", "Complete profile title"],
                ["personalSection", "Personal section"],
                ["academicSection", "Academic section"],
                ["careerSection", "Career section"],
                ["documentsSection", "Documents section"],
                ["organisationSection", "Organisation section"],
                ["contactSection", "Contact section"],
                ["submitSection", "Submit section"],
                ["submitHelp", "Submit help"],
                ["submitDisabled", "Submit disabled help"],
                ["pendingBanner", "Pending approval banner"],
                ["graduateNote", "Graduate note"],
                ["save", "Save button"],
                ["upload", "Upload button"],
                ["replace", "Replace button"],
                ["uploaded", "Uploaded state"],
                ["notUploaded", "Not uploaded state"],
                ["intro", "Introduction"],
                ["progressLabel", "Progress label"],
                ["complete", "Complete state"],
                ["incomplete", "Incomplete state"],
                ["currentStudent", "Current student option"],
                ["graduated", "Graduated option"],
                ["selectPrompt", "Empty select option"],
                ["listHint", "Comma list hint"],
                ["cgpaHint", "CGPA hint"],
                ["rejectedBanner", "Rejected banner"],
              ] as const
            ).map(([key, label]) => (
              <Field key={key} id={key} label={label}>
                <Input
                  id={key}
                  value={document.profile[key]}
                  onChange={(event) =>
                    setDocument({
                      ...document,
                      profile: { ...document.profile, [key]: event.target.value },
                    })
                  }
                />
              </Field>
            ))}
            {Object.entries(document.profile.labels).map(([key, label]) => (
              <Field key={key} id={`label-${key}`} label={`Checklist label: ${key}`}>
                <Input
                  id={`label-${key}`}
                  value={label}
                  onChange={(event) =>
                    setDocument({
                      ...document,
                      profile: {
                        ...document.profile,
                        labels: { ...document.profile.labels, [key]: event.target.value },
                      },
                    })
                  }
                />
              </Field>
            ))}
          </div>
        ) : null}

        {tab === "Auth" ? (
          <div className="grid gap-4">
            <Field id="loginTitle" label="Login title">
              <Input id="loginTitle" value={document.auth.loginTitle} onChange={(event) => setDocument({ ...document, auth: { ...document.auth, loginTitle: event.target.value } })} />
            </Field>
            <Field id="loginSubtitle" label="Login subtitle">
              <Input id="loginSubtitle" value={document.auth.loginSubtitle} onChange={(event) => setDocument({ ...document, auth: { ...document.auth, loginSubtitle: event.target.value } })} />
            </Field>
            <Field id="registerTitle" label="Register title">
              <Input id="registerTitle" value={document.auth.registerTitle} onChange={(event) => setDocument({ ...document, auth: { ...document.auth, registerTitle: event.target.value } })} />
            </Field>
            <Field id="registerSubtitle" label="Register subtitle">
              <Input id="registerSubtitle" value={document.auth.registerSubtitle} onChange={(event) => setDocument({ ...document, auth: { ...document.auth, registerSubtitle: event.target.value } })} />
            </Field>
            <label className="flex min-h-11 items-center gap-2">
              <input
                type="checkbox"
                checked={document.auth.publicEmployerSignup}
                onChange={(event) => setDocument({ ...document, auth: { ...document.auth, publicEmployerSignup: event.target.checked } })}
              />
              Public employer signup
            </label>
          </div>
        ) : null}

        {tab === "Campus" ? (
          <div className="grid gap-4">
            <div className="space-y-4">
              <p className="text-sm font-medium text-[var(--color-heading)]">Faculties and departments</p>
              {document.campus.faculties.map((faculty, index) => (
                <div key={`${faculty.name}-${index}`} className="grid gap-3 rounded-lg border border-[var(--color-border)] p-3">
                  <Field id={`faculty-${index}`} label="Faculty name">
                    <Input
                      id={`faculty-${index}`}
                      value={faculty.name}
                      onChange={(event) => {
                        const faculties = document.campus.faculties.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, name: event.target.value } : item,
                        )
                        setDocument({
                          ...document,
                          campus: {
                            ...document.campus,
                            faculties,
                            departments: faculties.flatMap((item) => item.departments),
                          },
                        })
                      }}
                    />
                  </Field>
                  <Field id={`faculty-departments-${index}`} label="Departments" hint="One department per line.">
                    <Textarea
                      id={`faculty-departments-${index}`}
                      value={faculty.departments.join("\n")}
                      onChange={(event) => {
                        const departments = event.target.value.split("\n").map((item) => item.trim()).filter(Boolean)
                        const faculties = document.campus.faculties.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, departments } : item,
                        )
                        setDocument({
                          ...document,
                          campus: {
                            ...document.campus,
                            faculties,
                            departments: faculties.flatMap((item) => item.departments),
                          },
                        })
                      }}
                    />
                  </Field>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      const faculties = document.campus.faculties.filter((_, itemIndex) => itemIndex !== index)
                      setDocument({
                        ...document,
                        campus: {
                          ...document.campus,
                          faculties,
                          departments: faculties.flatMap((item) => item.departments),
                        },
                      })
                    }}
                  >
                    Remove faculty
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="secondary"
                onClick={() =>
                  setDocument({
                    ...document,
                    campus: {
                      ...document.campus,
                      faculties: [...document.campus.faculties, { name: "New faculty", departments: ["New department"] }],
                    },
                  })
                }
              >
                Add faculty
              </Button>
            </div>
            <Field id="levels" label="Levels">
              <Input id="levels" value={document.campus.levels.join(", ")} onChange={(event) => setDocument({ ...document, campus: { ...document.campus, levels: event.target.value.split(",").map((item) => item.trim()).filter(Boolean) } })} />
            </Field>
            <Field id="gradingScale" label="Grading scale">
              <Input id="gradingScale" value={document.campus.gradingScale} onChange={(event) => setDocument({ ...document, campus: { ...document.campus, gradingScale: event.target.value } })} />
            </Field>
            <Field id="industrialTrainingLabel" label="Industrial training label">
              <Input id="industrialTrainingLabel" value={document.campus.industrialTrainingLabel} onChange={(event) => setDocument({ ...document, campus: { ...document.campus, industrialTrainingLabel: event.target.value } })} />
            </Field>
            <p className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-900">
              Module switches here control public pages, navigation, and dashboards. For operational settings (like student verification or listing approval), see{" "}
              <Link href="/system/settings" className="font-semibold underline">Portal settings</Link>.
            </p>
            {Object.entries(document.modules).map(([key, enabled]) => (
              <label key={key} className="flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(event) => setDocument({ ...document, modules: { ...document.modules, [key]: event.target.checked } })}
                />
                {key}
              </label>
            ))}
          </div>
        ) : null}

        {tab === "Email" ? (
          <div className="grid gap-4">
            <Field id="senderName" label="Sender name">
              <Input id="senderName" value={document.email.senderName} onChange={(event) => setDocument({ ...document, email: { ...document.email, senderName: event.target.value } })} />
            </Field>
            <Field id="emailFooter" label="Email footer">
              <Input id="emailFooter" value={document.email.footer} onChange={(event) => setDocument({ ...document, email: { ...document.email, footer: event.target.value } })} />
            </Field>
            <Field id="emailSupport" label="Support address">
              <Input id="emailSupport" value={document.email.supportEmail} onChange={(event) => setDocument({ ...document, email: { ...document.email, supportEmail: event.target.value } })} />
            </Field>
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-3">
          <Button type="button" onClick={() => void send("draft", resolved as unknown as Record<string, unknown>)}>Save draft</Button>
          <Button type="button" onClick={() => void send("publish", { document: resolved })}>Publish</Button>
          <Button type="button" variant="secondary" onClick={() => void previewFullPage()}>Preview full page</Button>
          <Button type="button" variant="secondary" onClick={() => void send("revert")}>Revert to previous version</Button>
          <Button type="button" variant="secondary" onClick={() => void send("reset")}>Reset to school defaults</Button>
        </div>
      </div>
      <aside className="hidden xl:sticky xl:top-4 xl:block xl:max-h-[calc(100dvh-2rem)] xl:self-start xl:overflow-y-auto rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-sm">
        <CustomiserPreview document={resolved} publishedName={publishedName} publishedVersion={publishedVersion} unsaved={unsaved} onJump={jumpTo} onPreviewFullPage={() => void previewFullPage()} />
      </aside>
    </div>
  )
}
