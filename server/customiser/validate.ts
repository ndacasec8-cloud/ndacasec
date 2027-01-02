import { z } from "zod"
import { flattenDepartments, normaliseFaculties } from "@/school/campus"
import { HOME_SECTIONS, SAFE_FONTS, type OverlayDocument } from "@/server/customiser/document"

const hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Use a 6-digit hex colour")
const faviconBackground = z.union([hex, z.literal("transparent")])
const text = (max: number) => z.string().trim().min(1).max(max)
const optionalText = (max: number) => z.string().trim().max(max)

export const sanitiseCss = (input: string): string => {
  const css = input.slice(0, 8000)
  if (/@import|expression\s*\(|javascript:|behavior\s*:|-moz-binding|<\/|url\s*\(/i.test(css)) {
    throw new Error("Custom CSS contains a blocked pattern")
  }
  return css.replace(/[<>]/g, "")
}

export const sanitiseText = (input: string): string =>
  input.replace(/<[^>]*>/g, "").replace(/javascript:/gi, "")

const channel = (value: number) => {
  const scaled = value / 255
  return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4
}

export const contrastRatio = (foreground: string, background: string): number => {
  const parse = (hexColour: string) => {
    const value = hexColour.replace("#", "")
    return [0, 2, 4].map((index) => Number.parseInt(value.slice(index, index + 2), 16))
  }
  const [fr, fg, fb] = parse(foreground)
  const [br, bg, bb] = parse(background)
  const l1 = 0.2126 * channel(fr) + 0.7152 * channel(fg) + 0.0722 * channel(fb)
  const l2 = 0.2126 * channel(br) + 0.7152 * channel(bg) + 0.0722 * channel(bb)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

export const suggestDarkerHex = (hexColour: string): string => {
  const clean = hexColour.replace("#", "")
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return "#0D4B3E"
  let r = Number.parseInt(clean.slice(0, 2), 16)
  let g = Number.parseInt(clean.slice(2, 4), 16)
  let b = Number.parseInt(clean.slice(4, 6), 16)
  for (let step = 0; step < 12; step += 1) {
    const candidate = `#${[r, g, b].map((c) => Math.max(0, Math.round(c)).toString(16).padStart(2, "0")).join("")}`
    if (contrastRatio("#FFFFFF", candidate) >= 4.5) return candidate
    r *= 0.82
    g *= 0.82
    b *= 0.82
  }
  return "#0D4B3E"
}

export const contrastWarnings = (document: OverlayDocument): string[] => {
  const warnings: string[] = []
  if (contrastRatio("#FFFFFF", document.theme.primary) < 4.5) {
    warnings.push("White text will be hard to read on this primary colour. Try a darker shade.")
  }
  if (contrastRatio(document.theme.text, document.theme.background) < 4.5) {
    warnings.push("Body text will be hard to read on this background colour. Try more contrast.")
  }
  if (contrastRatio("#FFFFFF", document.theme.sidebar) < 4.5) {
    warnings.push("White text will be hard to read on this sidebar colour. Try a darker shade.")
  }
  if (contrastRatio(document.theme.footerMuted, document.theme.footer) < 4.5) {
    warnings.push("Footer text will be hard to read on this footer colour. Try a darker footer or lighter text.")
  }
  if (contrastRatio(document.theme.footerHeading, document.theme.footer) < 4.5) {
    warnings.push("Footer headings will be hard to read on this footer colour. Try a lighter heading colour.")
  }
  if (contrastRatio(document.theme.headerText, document.theme.headerBackground) < 4.5) {
    warnings.push("Header text will be hard to read on the header background. Try more contrast.")
  }
  if (contrastRatio(document.theme.headerActiveText, document.theme.headerBackground) < 4.5) {
    warnings.push("The active menu text will be hard to read on the header background. Try more contrast.")
  }
  if (contrastRatio(document.theme.headerButtonText, document.theme.headerButtonBackground) < 4.5) {
    warnings.push("The Login button text will be hard to read on its background. Try more contrast.")
  }
  return warnings
}

const href = z
  .string()
  .trim()
  .max(300)
  .refine((value) => value.startsWith("/") || value.startsWith("https://"), "Links must be site paths or https URLs")

export const overlayDocumentSchema = z.object({
  identity: z.object({
    schoolName: text(120),
    centreName: text(120),
    shortName: text(40),
    tagline: optionalText(200),
    logoSrc: optionalText(300),
    logoAlt: optionalText(120),
    logoStyle: z.enum(["plain", "rounded", "circle"]),
    showCentreName: z.boolean(),
    faviconSrc: optionalText(300),
    useLogoAsFavicon: z.boolean(),
    faviconBackground,
    address: optionalText(200),
    phone: optionalText(40),
    supportEmail: z.string().email(),
    socialLinks: z.array(z.object({ label: text(40), href })).max(8),
    officeHours: optionalText(160),
    footerLogoBadge: z.boolean(),
  }),
  theme: z.object({
    primary: hex,
    primaryDark: hex,
    accent: hex,
    navy: hex,
    text: hex,
    background: hex,
    sidebar: hex,
    footer: hex,
    footerMuted: hex,
    footerHeading: hex,
    headerBackground: hex,
    headerText: hex,
    headerHoverBackground: hex,
    headerHoverText: hex,
    headerActiveBackground: hex,
    headerActiveText: hex,
    headerButtonBackground: hex,
    headerButtonText: hex,
    buttonHover: hex,
    focusRing: hex,
    link: hex,
    bannerBackground: hex,
    bannerText: hex,
    colourAuto: z.object({
      primaryDark: z.boolean(),
      headerBackground: z.boolean(),
      headerText: z.boolean(),
      headerHoverBackground: z.boolean(),
      headerHoverText: z.boolean(),
      headerActiveBackground: z.boolean(),
      headerActiveText: z.boolean(),
      headerButtonBackground: z.boolean(),
      headerButtonText: z.boolean(),
      buttonHover: z.boolean(),
      focusRing: z.boolean(),
      link: z.boolean(),
      bannerBackground: z.boolean(),
      bannerText: z.boolean(),
      footerHeading: z.boolean(),
    }),
    heading: hex,
    fontFamily: z.enum(SAFE_FONTS),
    radius: z.string().regex(/^\d+(\.\d+)?(rem|px)$/),
    darkMode: z.boolean(),
    customCss: z.string().max(8000),
  }),
  home: z.object({
    slides: z
      .array(
        z.object({
          eyebrow: text(80),
          title: text(120),
          subtitle: text(120),
          body: text(600),
          image: text(300),
          primary: z.object({ href, label: text(40) }),
          secondary: z.object({ href, label: text(40) }),
        }),
      )
      .min(1)
      .max(6),
    sectionOrder: z.array(z.enum(HOME_SECTIONS)).min(1),
    hiddenSections: z.array(z.enum(HOME_SECTIONS)),
    featuresEyebrow: text(80),
    featuresTitle: text(80),
    features: z.array(z.object({ title: text(80), body: text(300), icon: optionalText(40).optional() })).max(8),
    aboutEyebrow: text(80),
    aboutTitle: text(160),
    aboutImage: text(300),
    buildingCaption: text(160),
    visionTitle: text(40),
    vision: text(800),
    missionTitle: text(40),
    mission: text(800),
    opportunitiesEyebrow: text(80),
    opportunitiesTitle: text(80),
    eventsEyebrow: text(80),
    eventsTitle: text(80),
    testimonialsEyebrow: text(80),
    testimonialsTitle: text(80),
    testimonials: z
      .array(
        z.object({
          text: text(500),
          author: text(80),
          dept: text(80),
          initials: text(4),
        }),
      )
      .max(8),
    bookingEyebrow: text(80),
    bookingTitle: text(80),
    bookingBody: text(300),
  }),
  pages: z.object({
    aboutTitle: text(120),
    aboutIntro: text(800),
    aboutSupport: text(800),
    aboutWelcomeTitle: text(160),
    aboutTeam: z
      .array(
        z.object({
          name: text(80),
          role: text(80),
          photo: optionalText(300),
        }),
      )
      .max(20)
      .optional()
      .default([]),
    contactTitle: text(80),
    contactIntro: text(400),
    faqTitle: text(80),
    faqIntro: text(400),
    faqItems: z.array(z.object({ question: text(160), answer: text(600) })).max(20),
    privacyTitle: text(80),
    privacyBody: text(4000),
    termsTitle: text(80),
    termsBody: text(4000),
    footerText: text(400),
    newsletterText: text(120),
    quickLinksLabel: text(40),
    audienceLinksLabel: text(60),
    copyrightLine: text(200),
    designedBy: optionalText(80),
    footerColumns: z.object({
      brand: z.boolean(),
      quickLinks: z.boolean(),
      audience: z.boolean(),
      contact: z.boolean(),
      newsletter: z.boolean(),
      officeHours: z.boolean(),
      socialLinks: z.boolean(),
    }),
    banners: z.record(z.string(), z.object({ title: text(120), crumb: text(80) })),
  }),
  nav: z
    .array(
      z.object({
        href,
        label: text(40),
        module: z
          .enum([
            "opportunities",
            "events",
            "resources",
            "counselling",
            "alumni",
            "siwes",
            "cvClinic",
            "traineeSeasons",
            "outcomes",
            "readiness",
          ])
          .optional(),
      }),
    )
    .max(16),
  sidebar: z.record(z.string(), z.array(z.object({ href, label: text(40) }))),
  dashboardTitles: z.record(z.string(), text(40)),
  portalTitles: z.record(z.string(), text(40)),
  emptyStates: z.object({
    opportunities: text(160),
    events: text(160),
    resources: text(160),
    recommendations: text(160),
  }),
  auth: z.object({
    loginTitle: text(80),
    loginSubtitle: text(160),
    registerTitle: text(80),
    registerSubtitle: text(160),
    publicEmployerSignup: z.boolean(),
  }),
  campus: z.object({
    faculties: z
      .array(
        z.object({
          name: text(80),
          departments: z.array(text(80)).min(1).max(40),
        }),
      )
      .min(1)
      .max(20),
    departments: z.array(text(80)).min(1).max(80),
    levels: z.array(text(20)).min(1).max(20),
    gradingScale: text(10),
    industrialTrainingLabel: text(40),
    roleLabels: z.object({
      student: text(40),
      alumni: text(40),
      employer: text(40),
      counsellor: text(40),
      casecAdmin: text(40),
      systemAdmin: text(40),
    }),
  }),
  modules: z.object({
    opportunities: z.boolean(),
    events: z.boolean(),
    resources: z.boolean(),
    counselling: z.boolean(),
    alumni: z.boolean(),
    siwes: z.boolean(),
    cvClinic: z.boolean(),
    traineeSeasons: z.boolean(),
    outcomes: z.boolean(),
    readiness: z.boolean(),
  }),
  email: z.object({
    senderName: text(80),
    footer: text(200),
    supportEmail: z.string().email(),
    logoSrc: text(300),
  }),
  legal: z.object({
    privacyLabel: text(40),
    termsLabel: text(40),
    aboutLabel: text(40),
    contactLabel: text(40),
    footerPrivacyLabel: text(40),
    footerTermsLabel: text(40),
    faqLabel: text(40),
  }),
  profile: z.object({
    completeTitle: text(80),
    personalSection: text(40),
    academicSection: text(40),
    careerSection: text(40),
    documentsSection: text(40),
    organisationSection: text(40),
    contactSection: text(40),
    submitSection: text(40),
    submitHelp: text(240),
    submitDisabled: text(160),
    pendingBanner: text(200),
    graduateNote: text(200),
    save: text(20),
    uploaded: text(40),
    notUploaded: text(40),
    replace: text(20),
    upload: text(20),
    intro: text(200),
    progressLabel: text(60),
    complete: text(40),
    incomplete: text(40),
    currentStudent: text(40),
    graduated: text(40),
    selectPrompt: text(40),
    listHint: text(120),
    cgpaHint: text(160),
    rejectedBanner: text(200),
    labels: z.record(z.string(), text(80)),
  }),
})

export const parseOverlayDocument = (value: unknown): OverlayDocument => {
  const parsed = overlayDocumentSchema.parse(value) as OverlayDocument
  parsed.campus.faculties = normaliseFaculties(parsed.campus.faculties, parsed.campus.departments)
  parsed.campus.departments = flattenDepartments(parsed.campus.faculties)
  const names = new Set<string>()
  for (const faculty of parsed.campus.faculties) {
    if (names.has(faculty.name)) throw new Error("Faculty names must be unique")
    names.add(faculty.name)
  }
  parsed.theme.customCss = sanitiseCss(parsed.theme.customCss)
  parsed.pages.privacyBody = sanitiseText(parsed.pages.privacyBody)
  parsed.pages.termsBody = sanitiseText(parsed.pages.termsBody)
  parsed.pages.footerText = sanitiseText(parsed.pages.footerText)
  parsed.pages.newsletterText = sanitiseText(parsed.pages.newsletterText)
  parsed.pages.copyrightLine = sanitiseText(parsed.pages.copyrightLine)
  parsed.pages.designedBy = sanitiseText(parsed.pages.designedBy)
  parsed.identity.officeHours = sanitiseText(parsed.identity.officeHours)
  return parsed
}
