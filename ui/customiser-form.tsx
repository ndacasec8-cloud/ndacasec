"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { BrandLogo } from "@/ui/brand-logo"
import { Field, Input, Textarea } from "@/ui/field"
import { ImageUpload } from "@/ui/image-upload"
import type { OverlayDocument } from "@/server/customiser/document"
import { defaultOverlayDocument, HOME_SECTIONS, SAFE_FONTS, uploadedLogo } from "@/server/customiser/document"

const TABS = [
  "Identity",
  "Theme",
  "Home",
  "Pages",
  "Navigation",
  "Auth",
  "Campus",
  "Profile",
  "Email",
] as const

const DEFAULTS = defaultOverlayDocument()

const defaultSlideImage = (index: number) => (DEFAULTS.home.slides[index] ?? DEFAULTS.home.slides[0]!).image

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

  const logo = uploadedLogo(document.identity)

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
    router.refresh()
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
            <ImageUpload
              label="Logo"
              help="Shown in the site header, on the sign-in pages and in the dashboard sidebar. A PNG with a clear background works best."
              slot="logo"
              src={document.identity.logoSrc}
              isDefault={!logo}
              defaultText="No logo uploaded. The short name is shown in a circle instead."
              defaultPreview={
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--color-primary)] p-1 text-center text-xs font-black text-white">
                  {document.identity.shortName}
                </span>
              }
              onChange={(src) => setIdentityImage("logoSrc", src)}
              onRemove={() => setIdentityImage("logoSrc", DEFAULTS.identity.logoSrc)}
            />
            <ImageUpload
              label="Browser tab icon"
              help="The small picture on the browser tab. Use a square image."
              slot="favicon"
              src={document.identity.faviconSrc}
              isDefault={document.identity.faviconSrc === DEFAULTS.identity.faviconSrc}
              defaultText="The school's default icon is in use."
              onChange={(src) => setIdentityImage("faviconSrc", src)}
              onRemove={() => setIdentityImage("faviconSrc", DEFAULTS.identity.faviconSrc)}
            />
          </div>
        ) : null}

        {tab === "Theme" ? (
          <div className="grid gap-4 md:grid-cols-2">
            {(
              [
                ["primary", "Primary"],
                ["primaryDark", "Primary dark"],
                ["accent", "Accent"],
                ["navy", "Navy"],
                ["text", "Text"],
                ["background", "Background"],
                ["sidebar", "Sidebar"],
                ["footer", "Footer"],
              ] as const
            ).map(([key, label]) => (
              <Field key={key} id={key} label={label}>
                <div className="flex gap-2">
                  <input
                    aria-label={`${label} colour picker`}
                    type="color"
                    value={document.theme[key]}
                    onChange={(event) => setDocument({ ...document, theme: { ...document.theme, [key]: event.target.value } })}
                    className="h-11 w-14 rounded border border-gray-300"
                  />
                  <Input
                    id={key}
                    value={document.theme[key]}
                    onChange={(event) => setDocument({ ...document, theme: { ...document.theme, [key]: event.target.value } })}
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
            <Field id="radius" label="Border radius">
              <Input id="radius" value={document.theme.radius} onChange={(event) => setDocument({ ...document, theme: { ...document.theme, radius: event.target.value } })} />
            </Field>
            <label className="flex min-h-11 items-center gap-2">
              <input
                type="checkbox"
                checked={document.theme.darkMode}
                onChange={(event) => setDocument({ ...document, theme: { ...document.theme, darkMode: event.target.checked } })}
              />
              Dark mode
            </label>
            <Field id="customCss" label="Custom CSS">
              <Textarea id="customCss" value={document.theme.customCss} onChange={(event) => setDocument({ ...document, theme: { ...document.theme, customCss: event.target.value } })} />
            </Field>
          </div>
        ) : null}

        {tab === "Home" ? (
          <div className="space-y-4">
            {document.home.slides.map((slide, index) => (
              <fieldset key={index} className="min-w-0 space-y-4 rounded-xl border border-gray-200 p-4">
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
      <aside className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm" style={previewStyle}>
        <p className="text-xs font-bold uppercase tracking-[0.2em]">Live preview</p>
        <div className="mt-3 rounded-xl p-4 text-white" style={{ background: document.theme.primary }}>
          {logo ? (
            <BrandLogo logo={logo} className="mb-2 h-12 max-w-40" />
          ) : (
            <p className="text-lg font-black">{document.identity.shortName}</p>
          )}
          <p>{document.identity.centreName}</p>
          <p className="text-sm">{document.identity.schoolName}</p>
        </div>
        <p className="mt-4 text-sm">Published centre: {publishedName}</p>
        <p className="text-sm">Published version: {publishedVersion}</p>
        <Link href="/" className="mt-4 inline-flex min-h-11 items-center font-semibold" style={{ color: document.theme.primary }}>
          Open home page
        </Link>
      </aside>
    </div>
  )
}
