import { aboutContent } from "@/school/content/about"
import { contactContent } from "@/school/content/contact"
import { faqContent } from "@/school/content/faq"
import { homeContent } from "@/school/content/home"
import { schoolConfig, type ModuleKey, type NavItem } from "@/school/school.config"
import { schoolTheme } from "@/school/theme"
import { dashboardNav, portalTitle } from "@/ui/dashboard-nav"
import type { Role } from "@/server/auth/roles"

export const SAFE_FONTS = [
  '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif',
  "Georgia, serif",
  "system-ui, sans-serif",
  "Arial, Helvetica, sans-serif",
  "Verdana, Geneva, sans-serif",
  "Tahoma, Geneva, sans-serif",
  '"Trebuchet MS", sans-serif',
  '"Times New Roman", Times, serif',
] as const

export const HOME_SECTIONS = [
  "hero",
  "features",
  "about",
  "opportunities",
  "events",
  "testimonials",
  "booking",
] as const

export type HomeSectionId = (typeof HOME_SECTIONS)[number]

export type OverlayDocument = {
  identity: {
    schoolName: string
    centreName: string
    shortName: string
    tagline: string
    logoSrc: string
    logoAlt: string
    faviconSrc: string
    address: string
    phone: string
    supportEmail: string
    socialLinks: { label: string; href: string }[]
  }
  theme: {
    primary: string
    primaryDark: string
    accent: string
    navy: string
    text: string
    background: string
    sidebar: string
    footer: string
    footerMuted: string
    heading: string
    fontFamily: string
    radius: string
    darkMode: boolean
    customCss: string
  }
  home: {
    slides: {
      eyebrow: string
      title: string
      subtitle: string
      body: string
      image: string
      primary: { href: string; label: string }
      secondary: { href: string; label: string }
    }[]
    sectionOrder: HomeSectionId[]
    hiddenSections: HomeSectionId[]
    featuresEyebrow: string
    featuresTitle: string
    features: { title: string; body: string }[]
    aboutEyebrow: string
    aboutTitle: string
    buildingCaption: string
    visionTitle: string
    vision: string
    missionTitle: string
    mission: string
    opportunitiesEyebrow: string
    opportunitiesTitle: string
    eventsEyebrow: string
    eventsTitle: string
    testimonialsEyebrow: string
    testimonialsTitle: string
    testimonials: { text: string; author: string; dept: string; initials: string }[]
    bookingEyebrow: string
    bookingTitle: string
    bookingBody: string
  }
  pages: {
    aboutTitle: string
    aboutIntro: string
    aboutSupport: string
    aboutWelcomeTitle: string
    contactTitle: string
    contactIntro: string
    faqTitle: string
    faqIntro: string
    faqItems: { question: string; answer: string }[]
    privacyTitle: string
    privacyBody: string
    termsTitle: string
    termsBody: string
    footerText: string
    newsletterText: string
    banners: Record<string, { title: string; crumb: string }>
  }
  nav: NavItem[]
  sidebar: Record<Role, { href: string; label: string }[]>
  dashboardTitles: Record<Role, string>
  portalTitles: Record<Role, string>
  emptyStates: {
    opportunities: string
    events: string
    resources: string
    recommendations: string
  }
  auth: {
    loginTitle: string
    loginSubtitle: string
    registerTitle: string
    registerSubtitle: string
    publicEmployerSignup: boolean
  }
  campus: {
    departments: string[]
    levels: string[]
    gradingScale: string
    industrialTrainingLabel: string
    roleLabels: typeof schoolConfig.roleLabels
  }
  modules: Record<ModuleKey, boolean>
  email: {
    senderName: string
    footer: string
    supportEmail: string
    logoSrc: string
  }
  legal: typeof schoolConfig.legal
}

const roles: Role[] = [
  "student",
  "alumni",
  "employer",
  "counsellor",
  "casec_admin",
  "system_admin",
]

export const defaultOverlayDocument = (): OverlayDocument => ({
  identity: {
    schoolName: schoolConfig.schoolName,
    centreName: schoolConfig.centreName,
    shortName: schoolConfig.shortName,
    tagline: `${schoolConfig.centreName}, ${schoolConfig.schoolName}`,
    logoSrc: schoolConfig.logoSrc,
    logoAlt: schoolConfig.logoAlt,
    faviconSrc: schoolConfig.logoSrc,
    address: schoolConfig.address,
    phone: schoolConfig.contactPhone,
    supportEmail: schoolConfig.supportEmail,
    socialLinks: [],
  },
  theme: {
    primary: schoolTheme.colors.primary,
    primaryDark: schoolTheme.colors.primaryDark,
    accent: schoolTheme.colors.accent,
    navy: schoolTheme.colors.navy,
    text: schoolTheme.colors.foreground,
    background: schoolTheme.colors.background,
    sidebar: schoolTheme.colors.navy,
    footer: schoolTheme.colors.footer,
    footerMuted: schoolTheme.colors.footerMuted,
    heading: schoolTheme.colors.heading,
    fontFamily: schoolTheme.fonts.sans,
    radius: schoolTheme.radius,
    darkMode: false,
    customCss: "",
  },
  home: {
    slides: homeContent.slides.map((slide) => ({ ...slide })),
    sectionOrder: [...HOME_SECTIONS],
    hiddenSections: [],
    featuresEyebrow: homeContent.featuresEyebrow,
    featuresTitle: homeContent.featuresTitle,
    features: homeContent.features.map((feature) => ({ ...feature })),
    aboutEyebrow: homeContent.aboutEyebrow,
    aboutTitle: homeContent.aboutTitle,
    buildingCaption: homeContent.buildingCaption,
    visionTitle: homeContent.visionTitle,
    vision: homeContent.vision,
    missionTitle: homeContent.missionTitle,
    mission: homeContent.mission,
    opportunitiesEyebrow: homeContent.opportunitiesEyebrow,
    opportunitiesTitle: homeContent.opportunitiesTitle,
    eventsEyebrow: homeContent.eventsEyebrow,
    eventsTitle: homeContent.eventsTitle,
    testimonialsEyebrow: homeContent.testimonialsEyebrow,
    testimonialsTitle: homeContent.testimonialsTitle,
    testimonials: homeContent.testimonials.map((item) => ({ ...item })),
    bookingEyebrow: homeContent.bookingEyebrow,
    bookingTitle: homeContent.bookingTitle,
    bookingBody: homeContent.bookingBody,
  },
  pages: {
    aboutTitle: aboutContent.title,
    aboutIntro: aboutContent.intro,
    aboutSupport: aboutContent.support,
    aboutWelcomeTitle: aboutContent.welcomeTitle,
    contactTitle: contactContent.title,
    contactIntro: contactContent.intro,
    faqTitle: faqContent.title,
    faqIntro: faqContent.intro,
    faqItems: faqContent.items.map((item) => ({ ...item })),
    privacyTitle: schoolConfig.legal.footerPrivacyLabel,
    privacyBody:
      "This portal collects only the information needed for career services. The full notice will be published before production launch.",
    termsTitle: schoolConfig.legal.footerTermsLabel,
    termsBody:
      "Use of this portal is limited to career-centre services for students, alumni, employers, and authorised staff.",
    footerText: `${schoolConfig.centreName}, ${schoolConfig.schoolName} – empowering students to discover and achieve their professional aspirations.`,
    newsletterText: "Let's hear from you.",
    banners: {
      about: { title: aboutContent.title, crumb: "About Us" },
      opportunities: { title: "Career Opportunities", crumb: "Career Opportunities" },
      events: { title: "Events", crumb: "Events" },
      resources: { title: "Resources", crumb: "Resources" },
      alumni: { title: "Alumni Connect", crumb: "Alumni Connect" },
      runLas: { title: "Life After School", crumb: "RUN-LAS" },
      contact: { title: contactContent.title, crumb: contactContent.title },
      faq: { title: faqContent.title, crumb: faqContent.title },
      privacy: { title: schoolConfig.legal.footerPrivacyLabel, crumb: schoolConfig.legal.footerPrivacyLabel },
      terms: { title: schoolConfig.legal.footerTermsLabel, crumb: schoolConfig.legal.footerTermsLabel },
    },
  },
  nav: schoolConfig.nav.map((item) => ({ ...item })),
  sidebar: Object.fromEntries(
    roles.map((role) => [
      role,
      dashboardNav(role).map((item) => ({ href: item.href, label: item.label })),
    ]),
  ) as OverlayDocument["sidebar"],
  dashboardTitles: {
    student: schoolConfig.dashboard.studentTitle,
    alumni: schoolConfig.dashboard.alumniTitle,
    employer: schoolConfig.dashboard.employerTitle,
    counsellor: schoolConfig.dashboard.counsellorTitle,
    casec_admin: schoolConfig.dashboard.adminTitle,
    system_admin: "Overview",
  },
  portalTitles: Object.fromEntries(roles.map((role) => [role, portalTitle(role)])) as OverlayDocument["portalTitles"],
  emptyStates: {
    opportunities: "No active opportunities found at the moment.",
    events: "No upcoming events scheduled.",
    resources: "No resources are published yet.",
    recommendations: "No recommendations right now.",
  },
  auth: {
    loginTitle: schoolConfig.auth.loginTitle,
    loginSubtitle: schoolConfig.auth.loginSubtitle,
    registerTitle: schoolConfig.auth.registerTitle,
    registerSubtitle: schoolConfig.auth.registerSubtitle,
    publicEmployerSignup: schoolConfig.publicEmployerSignup,
  },
  campus: {
    departments: [...schoolConfig.departments],
    levels: [...schoolConfig.levels],
    gradingScale: schoolConfig.gradingScale,
    industrialTrainingLabel: schoolConfig.industrialTrainingLabel,
    roleLabels: { ...schoolConfig.roleLabels },
  },
  modules: { ...schoolConfig.modules },
  email: {
    senderName: schoolConfig.email.senderName,
    footer: schoolConfig.email.footer,
    supportEmail: schoolConfig.supportEmail,
    logoSrc: schoolConfig.logoSrc,
  },
  legal: { ...schoolConfig.legal },
})

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value)

export const mergeOverlayDocument = (
  base: OverlayDocument,
  patch: unknown,
): OverlayDocument => {
  if (!isRecord(patch)) return base
  const next = structuredClone(base)
  const assign = (target: Record<string, unknown>, source: Record<string, unknown>) => {
    for (const [key, value] of Object.entries(source)) {
      if (value === undefined) continue
      if (isRecord(value) && isRecord(target[key])) {
        assign(target[key] as Record<string, unknown>, value)
      } else {
        target[key] = value
      }
    }
  }
  assign(next as unknown as Record<string, unknown>, patch)
  return next
}

export const legacyPatchToDocument = (payload: Record<string, unknown>): Record<string, unknown> => {
  const patch: Record<string, unknown> = {}
  if (payload.centreName || payload.shortName || payload.logoSrc || payload.logoAlt || payload.supportEmail) {
    patch.identity = {
      ...(payload.centreName ? { centreName: payload.centreName } : {}),
      ...(payload.shortName ? { shortName: payload.shortName } : {}),
      ...(payload.logoSrc ? { logoSrc: payload.logoSrc } : {}),
      ...(payload.logoAlt ? { logoAlt: payload.logoAlt } : {}),
      ...(payload.supportEmail ? { supportEmail: payload.supportEmail } : {}),
    }
  }
  if (payload.primaryColor || payload.customCss || payload.darkMode !== undefined || payload.homepageSectionOrder) {
    patch.theme = {
      ...(payload.primaryColor ? { primary: payload.primaryColor } : {}),
      ...(payload.customCss ? { customCss: payload.customCss } : {}),
      ...(payload.darkMode !== undefined ? { darkMode: payload.darkMode } : {}),
    }
    if (payload.homepageSectionOrder) {
      patch.home = { sectionOrder: payload.homepageSectionOrder }
    }
  }
  if (payload.modules) patch.modules = payload.modules
  if (payload.departments) patch.campus = { departments: payload.departments }
  if (payload.nav) patch.nav = payload.nav
  if (payload.dashboardAdminTitle) {
    patch.dashboardTitles = { casec_admin: payload.dashboardAdminTitle }
  }
  if (payload.homeHeroTitle) {
    patch.home = { ...(patch.home as object), aboutTitle: payload.homeHeroTitle }
  }
  return { ...payload, ...patch }
}
