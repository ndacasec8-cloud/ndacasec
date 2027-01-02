"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Textarea } from "@/ui/field"
import type { OverlayDocument } from "@/server/customiser/document"
import { HOME_SECTIONS, SAFE_FONTS } from "@/server/customiser/document"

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
  const [tab, setTab] = useState<(typeof TABS)[number]>("Identity")
  const [document, setDocument] = useState(initial)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [liveWarnings, setLiveWarnings] = useState(warnings)

  const previewStyle = useMemo(
    () => ({
      background: document.theme.background,
      color: document.theme.text,
      borderRadius: document.theme.radius,
      fontFamily: document.theme.fontFamily,
    }),
    [document],
  )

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
      return
    }
    if (body.document) setDocument(body.document)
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
  }

  const upload = async (assetId: string, label: string, file: File, apply: (src: string) => void) => {
    setError("")
    setMessage("")
    const form = new FormData()
    form.set("assetId", assetId)
    form.set("file", file)
    const response = await fetch("/api/overlay/assets", { method: "POST", body: form })
    const body = (await response.json()) as { error?: string; src?: string; warnings?: string[] }
    if (!response.ok || !body.src) {
      setError(body.error ?? "The image could not be uploaded")
      return
    }
    apply(body.src)
    setMessage(
      body.warnings?.length
        ? `${label} uploaded. ${body.warnings.join(" ")}`
        : `${label} uploaded to draft. Click Save draft or Publish to apply.`,
    )
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div>
        <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Customiser sections">
          {TABS.map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={tab === item}
              className={`min-h-11 rounded-lg px-4 text-sm font-bold ${
                tab === item ? "bg-[var(--color-primary)] text-white" : "bg-white text-gray-700"
              }`}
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
        {contrastRatio(document.theme.headerActiveText, document.theme.headerActiveBackground) < 4.5 ? (
          <Alert tone="error">The active menu text will be hard to read on its background.</Alert>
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
            <Field id="logo" label="Logo upload">
              <div className="space-y-2">
                {document.identity.logoSrc && !document.identity.logoSrc.endsWith("/images/hero-bg.jpg") ? (
                  <div className="flex items-center gap-3 rounded border border-gray-200 bg-gray-50 p-2">
                    <img
                      src={document.identity.logoSrc}
                      alt={document.identity.logoAlt || "Current logo"}
                      className="h-12 w-auto max-w-[180px] object-contain"
                    />
                    <span className="flex-1 truncate text-xs text-gray-600">{document.identity.logoSrc}</span>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setDocument({ ...document, identity: { ...document.identity, logoSrc: "" } })}
                    >
                      Remove
                    </Button>
                  </div>
                ) : (
                  <p className="text-xs text-gray-500">No logo set — header will show short name ({document.identity.shortName}).</p>
                )}
                <Input id="logo" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) void upload("logo", "Logo", file, (src) => setDocument({ ...document, identity: { ...document.identity, logoSrc: src } }))
                }} />
                <Field id="logoStyle" label="Logo style">
                  <select
                    id="logoStyle"
                    className="min-h-11 w-full rounded border border-gray-300 px-3"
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
                <label className="flex min-h-11 items-center gap-2 text-sm text-gray-800">
                  <input
                    type="checkbox"
                    checked={document.identity.showCentreName}
                    onChange={(event) =>
                      setDocument({ ...document, identity: { ...document.identity, showCentreName: event.target.checked } })
                    }
                  />
                  Show centre name beside logo
                </label>
              </div>
            </Field>
            <Field id="favicon" label="Favicon upload">
              <div className="space-y-2">
                {document.identity.faviconSrc ? (
                  <div className="flex items-center gap-3 rounded border border-gray-200 bg-gray-50 p-2">
                    <img
                      src={document.identity.faviconSrc}
                      alt="Current favicon"
                      className="h-8 w-8 rounded bg-white object-contain p-0.5"
                    />
                    <span className="flex-1 truncate text-xs text-gray-600">{document.identity.faviconSrc}</span>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setDocument({ ...document, identity: { ...document.identity, faviconSrc: "" } })}
                    >
                      Remove
                    </Button>
                  </div>
                ) : (
                  <p className="text-xs text-gray-500">No custom favicon set.</p>
                )}
                <Input id="favicon" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) void upload("favicon", "Favicon", file, (src) => setDocument({ ...document, identity: { ...document.identity, faviconSrc: src } }))
                }} />
                <label className="flex min-h-11 items-center gap-2 text-sm text-gray-800">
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
                  <div className="flex gap-2">
                    <input
                      aria-label="Favicon background colour picker"
                      type="color"
                      value={document.identity.faviconBackground}
                      onChange={(event) =>
                        setDocument({ ...document, identity: { ...document.identity, faviconBackground: event.target.value } })
                      }
                      className="h-11 w-14 rounded border border-gray-300"
                    />
                    <Input
                      id="faviconBackground"
                      value={document.identity.faviconBackground}
                      onChange={(event) =>
                        setDocument({ ...document, identity: { ...document.identity, faviconBackground: event.target.value } })
                      }
                    />
                  </div>
                </Field>
              </div>
            </Field>
          </div>
        ) : null}

        {tab === "Theme" ? (
          <div className="space-y-6">
            <div>
              <p className="mb-2 text-sm font-semibold text-gray-800">Ready-made colour themes</p>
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
                          headerText: "#FFFFFF",
                          headerActiveBackground: preset.primaryDark,
                          headerActiveText: "#FFFFFF",
                          headerButtonBackground: preset.primaryDark,
                          headerButtonText: "#FFFFFF",
                        },
                      })
                    }
                    className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-50"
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
                  ["primary", "Primary"],
                  ["primaryDark", "Primary dark"],
                  ["accent", "Accent"],
                  ["heading", "Headings"],
                  ["text", "Body text"],
                  ["background", "Page background"],
                  ["sidebar", "Dashboard sidebar"],
                  ["footer", "Footer background"],
                  ["headerBackground", "Header background"],
                  ["headerText", "Header text"],
                  ["headerActiveBackground", "Menu active background"],
                  ["headerActiveText", "Menu active text"],
                  ["headerButtonBackground", "Login button background"],
                  ["headerButtonText", "Login button text"],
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
                      className="h-11 w-14 rounded border border-gray-300"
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
                  className="min-h-11 w-full rounded border border-gray-300 px-3"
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
            <details className="rounded-xl border border-gray-200 bg-gray-50 p-4">
              <summary className="cursor-pointer text-sm font-semibold text-gray-800">Advanced styling (corner radius &amp; custom CSS)</summary>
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
              <fieldset key={index} className="rounded-xl border border-gray-200 p-4">
                <legend className="px-2 font-semibold">Slide {index + 1}</legend>
                <Field id={`slide-title-${index}`} label="Headline">
                  <Input id={`slide-title-${index}`} value={slide.title} onChange={(event) => {
                    const slides = document.home.slides.map((item, itemIndex) => itemIndex === index ? { ...item, title: event.target.value } : item)
                    setDocument({ ...document, home: { ...document.home, slides } })
                  }} />
                </Field>
                <Field id={`slide-body-${index}`} label="Subtext">
                  <Textarea id={`slide-body-${index}`} value={slide.body} onChange={(event) => {
                    const slides = document.home.slides.map((item, itemIndex) => itemIndex === index ? { ...item, body: event.target.value } : item)
                    setDocument({ ...document, home: { ...document.home, slides } })
                  }} />
                </Field>
                <Field id={`slide-image-${index}`} label="Slide image">
                  <div className="space-y-2">
                    {slide.image ? (
                      <div className="flex items-center gap-3 rounded border border-gray-200 bg-gray-50 p-2">
                        <img src={slide.image} alt={`Slide ${index + 1} preview`} className="h-14 w-24 rounded object-cover" />
                        <span className="flex-1 truncate text-xs text-gray-600">{slide.image}</span>
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => {
                            const slides = document.home.slides.map((item, itemIndex) =>
                              itemIndex === index ? { ...item, image: `/images/hero-slide-${(index % 3) + 1}.jpg` } : item,
                            )
                            setDocument({ ...document, home: { ...document.home, slides } })
                          }}
                        >
                          Reset image
                        </Button>
                      </div>
                    ) : null}
                    <Input id={`slide-image-${index}`} type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => {
                      const file = event.target.files?.[0]
                      if (!file) return
                      void upload(`hero-${index + 1}`, `Slide ${index + 1} image`, file, (src) => {
                        const slides = document.home.slides.map((item, itemIndex) => itemIndex === index ? { ...item, image: src } : item)
                        setDocument({ ...document, home: { ...document.home, slides } })
                      })
                    }} />
                  </div>
                </Field>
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
            <Field id="vision" label="Vision">
              <Textarea id="vision" value={document.home.vision} onChange={(event) => setDocument({ ...document, home: { ...document.home, vision: event.target.value } })} />
            </Field>
            <Field id="mission" label="Mission">
              <Textarea id="mission" value={document.home.mission} onChange={(event) => setDocument({ ...document, home: { ...document.home, mission: event.target.value } })} />
            </Field>
          </div>
        ) : null}

        {tab === "Pages" ? (
          <div className="grid gap-4">
            <Field id="aboutIntro" label="About text">
              <Textarea id="aboutIntro" value={document.pages.aboutIntro} onChange={(event) => setDocument({ ...document, pages: { ...document.pages, aboutIntro: event.target.value } })} />
            </Field>
            <Field id="contactIntro" label="Contact text">
              <Textarea id="contactIntro" value={document.pages.contactIntro} onChange={(event) => setDocument({ ...document, pages: { ...document.pages, contactIntro: event.target.value } })} />
            </Field>
            <Field id="faqIntro" label="FAQ intro">
              <Textarea id="faqIntro" value={document.pages.faqIntro} onChange={(event) => setDocument({ ...document, pages: { ...document.pages, faqIntro: event.target.value } })} />
            </Field>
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
          </div>
        ) : null}

        {tab === "Navigation" ? (
          <div className="space-y-3">
            {document.nav.map((item, index) => (
              <div key={`${item.href}-${index}`} className="grid gap-2 md:grid-cols-2">
                <Input value={item.label} aria-label={`Nav label ${index + 1}`} onChange={(event) => {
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
              <p className="mb-3 text-sm font-semibold text-gray-800">Portal &amp; dashboard titles</p>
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
              <p className="mb-3 text-sm font-semibold text-gray-800">Empty-page messages</p>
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
              <p className="mb-3 text-sm font-semibold text-gray-800">Sidebar labels</p>
              <div className="grid gap-4 md:grid-cols-2">
                {(Object.entries(document.sidebar) as Array<[keyof typeof document.sidebar, { href: string; label: string }[]]>).map(([role, items]) => (
                  <div key={role} className="rounded-lg border border-gray-200 p-3">
                    <p className="mb-2 text-xs font-bold uppercase text-gray-500">{role}</p>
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
            <Field id="departments" label="Departments">
              <Textarea id="departments" value={document.campus.departments.join("\n")} onChange={(event) => setDocument({ ...document, campus: { ...document.campus, departments: event.target.value.split("\n").map((item) => item.trim()).filter(Boolean) } })} />
            </Field>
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
          <Button type="button" onClick={() => void send("draft", document as unknown as Record<string, unknown>)}>Save draft</Button>
          <Button type="button" onClick={() => void send("publish", { document })}>Publish</Button>
          <Button type="button" variant="secondary" onClick={() => void send("revert")}>Revert to previous version</Button>
          <Button type="button" variant="secondary" onClick={() => void send("reset")}>Reset to school defaults</Button>
        </div>
      </div>
      <aside className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm" style={previewStyle}>
        <p className="text-xs font-bold uppercase tracking-[0.2em]">Live preview</p>
        <div className="overflow-hidden rounded-xl border border-gray-200 shadow-sm">
          {/* Mini header */}
          <div className="flex items-center justify-between gap-2 px-3 py-2.5" style={{ background: document.theme.headerBackground, color: document.theme.headerText }}>
            <div className="flex min-w-0 items-center gap-2">
              {document.identity.logoSrc && !document.identity.logoSrc.endsWith("/images/hero-bg.jpg") ? (
                <img
                  src={document.identity.logoSrc}
                  alt=""
                  className={`h-8 w-auto max-w-[72px] object-contain ${document.identity.logoStyle === "circle" ? "rounded-full bg-white p-0.5" : document.identity.logoStyle === "rounded" ? "rounded" : ""}`}
                />
              ) : (
                <span className="text-[10px] font-black">{document.identity.shortName}</span>
              )}
              {document.identity.showCentreName ? (
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold">{document.identity.centreName}</p>
                  <p className="truncate text-[10px] opacity-80">{document.identity.schoolName}</p>
                </div>
              ) : null}
            </div>
            <span className="rounded px-2 py-0.5 text-[10px] font-semibold" style={{ background: document.theme.headerButtonBackground, color: document.theme.headerButtonText }}>Login</span>
          </div>
          <div className="flex gap-1 px-3 py-1.5" style={{ background: document.theme.headerBackground }}>
            <span className="rounded px-2 py-0.5 text-[10px] font-semibold" style={{ background: document.theme.headerActiveBackground, color: document.theme.headerActiveText }}>Home</span>
            <span className="rounded px-2 py-0.5 text-[10px] font-semibold" style={{ color: document.theme.headerText }}>Jobs</span>
          </div>
          {/* Mini hero */}
          <div className="relative p-4 text-white" style={{ background: document.theme.primaryDark }}>
            <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: document.theme.accent }}>
              {document.home.slides[0]?.eyebrow ?? "Career Portal"}
            </p>
            <p className="mt-1 text-sm font-bold leading-snug">{document.home.slides[0]?.title ?? document.identity.centreName}</p>
            <span className="mt-2 inline-block rounded px-2.5 py-1 text-[11px] font-semibold text-white" style={{ background: document.theme.primary, borderRadius: document.theme.radius }}>
              Explore opportunities
            </span>
          </div>
          {/* Mini content & sidebar sample */}
          <div className="grid grid-cols-[72px_1fr]" style={{ background: document.theme.background, color: document.theme.text }}>
            <div className="p-2 text-[10px] text-white" style={{ background: document.theme.sidebar }}>
              <p className="font-bold opacity-80">Sidebar</p>
              <p className="mt-1 truncate opacity-90">Overview</p>
              <p className="truncate opacity-70">Jobs</p>
            </div>
            <div className="p-3">
              <p className="text-xs font-bold" style={{ color: document.theme.heading }}>Sample card</p>
              <p className="mt-1 text-[11px] opacity-80">Body text preview on your selected background.</p>
            </div>
          </div>
          {/* Mini footer */}
          <div className="px-3 py-2 text-[10px]" style={{ background: document.theme.footer, color: document.theme.footerMuted }}>
            {document.identity.centreName} · {document.identity.supportEmail}
          </div>
        </div>
        <div className="text-xs text-gray-600">
          <p>Published centre: <span className="font-medium text-gray-900">{publishedName}</span></p>
          <p>Published version: <span className="font-medium text-gray-900">{publishedVersion}</span></p>
        </div>
        <Link href="/" className="inline-flex min-h-11 items-center text-sm font-semibold underline" style={{ color: document.theme.primary }}>
          Open home page
        </Link>
      </aside>
    </div>
  )
}
