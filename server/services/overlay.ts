import { desc, eq } from "drizzle-orm"
import { schoolConfig, type SchoolConfig } from "@/school/school.config"
import { adoptInstitutionalColour, schoolTheme } from "@/school/theme"
import {
  defaultOverlayDocument,
  legacyPatchToDocument,
  mergeOverlayDocument,
  type OverlayDocument,
} from "@/server/customiser/document"
import { readableText, resolveAutoColours } from "@/server/brand/derive"
import { applyPublishedHeaderFallback } from "@/server/brand/tokens"
import { contrastWarnings, parseOverlayDocument } from "@/server/customiser/validate"
import { ROLES } from "@/server/auth/roles"
import { getDb } from "@/server/db/client"
import { reconcileSidebar } from "@/ui/dashboard-nav"
import { overlayConfig, overlayVersions } from "@/server/db/schema"
import { writeAudit } from "@/server/services/audit"
import type { PortalAccount } from "@/server/services/accounts"

export type OverlayPayload = Omit<Partial<OverlayDocument>, "modules"> & {
  centreName?: string
  shortName?: string
  logoSrc?: string
  logoAlt?: string
  supportEmail?: string
  primaryColor?: string
  modules?: Partial<SchoolConfig["modules"]>
  departments?: string[]
  faculties?: { name: string; departments: string[] }[]
  nav?: SchoolConfig["nav"]
  homeHeroTitle?: string
  customCss?: string
  darkMode?: boolean
  homepageSectionOrder?: string[]
  dashboardAdminTitle?: string
}

const withoutPlaceholderFavicon = (document: OverlayDocument): OverlayDocument => {
  if (document.identity.faviconSrc === schoolConfig.logoSrc || document.identity.faviconSrc.endsWith("/images/hero-bg.jpg")) {
    return { ...document, identity: { ...document.identity, faviconSrc: "" } }
  }
  return document
}

const requireWriter = (actor: PortalAccount) => {
  if (actor.role !== "system_admin") {
    throw new Error("Overlay not found")
  }
}

const readRow = async () => {
  const db = getDb()
  const [row] = await db.select().from(overlayConfig).where(eq(overlayConfig.id, "school"))
  return row
}

export const getPublishedVersion = async (): Promise<number> => {
  try {
    const row = await readRow()
    return row?.publishedVersion ?? 0
  } catch {
    return 0
  }
}

const withInstitutionalDefaults = (document: OverlayDocument): OverlayDocument => {
  const theme = { ...document.theme }
  for (const [key, value] of Object.entries(theme)) {
    if (typeof value === "string" && value.startsWith("#")) {
      theme[key as keyof typeof theme] = adoptInstitutionalColour(value) as never
    }
  }
  return { ...document, theme }
}

const withCurrentSidebar = (document: OverlayDocument): OverlayDocument => ({
  ...document,
  sidebar: Object.fromEntries(
    ROLES.map((role) => [role, reconcileSidebar(role, document.sidebar[role])]),
  ) as OverlayDocument["sidebar"],
})

export const getPublishedDocument = async (): Promise<OverlayDocument> => {
  try {
    const row = await readRow()
    const defaults = defaultOverlayDocument()
    if (!row) return resolveAutoColours(defaults)
    const raw = (row.payload ?? {}) as Record<string, unknown>
    const source = raw.identity ? raw : legacyPatchToDocument(raw)
    const merged = withInstitutionalDefaults(mergeOverlayDocument(defaults, source))
    return withCurrentSidebar(
      parseOverlayDocument(withoutPlaceholderFavicon(applyPublishedHeaderFallback(merged, source))),
    )
  } catch {
    return defaultOverlayDocument()
  }
}

export const getDraftDocument = async (): Promise<OverlayDocument> => {
  const row = await readRow()
  if (row?.draft) {
    return withCurrentSidebar(
      parseOverlayDocument(
        withoutPlaceholderFavicon(
          applyPublishedHeaderFallback(withInstitutionalDefaults(mergeOverlayDocument(defaultOverlayDocument(), row.draft)), row.draft),
        ),
      ),
    )
  }
  return getPublishedDocument()
}

export const getOverlayPayload = async (): Promise<OverlayPayload> => {
  const document = await getPublishedDocument()
  return {
    ...document,
    centreName: document.identity.centreName,
    shortName: document.identity.shortName,
    logoSrc: document.identity.logoSrc,
    logoAlt: document.identity.logoAlt,
    supportEmail: document.identity.supportEmail,
    primaryColor: document.theme.primary,
    modules: document.modules,
    departments: document.campus.departments,
    faculties: document.campus.faculties,
    nav: document.nav,
    customCss: document.theme.customCss,
    darkMode: document.theme.darkMode,
    homepageSectionOrder: document.home.sectionOrder,
    dashboardAdminTitle: document.dashboardTitles.casec_admin,
  }
}

export const getLiveSchoolConfig = async (): Promise<SchoolConfig> => {
  const document = await getPublishedDocument()
  return {
    ...schoolConfig,
    schoolName: document.identity.schoolName,
    centreName: document.identity.centreName,
    shortName: document.identity.shortName,
    logoSrc: document.identity.logoSrc,
    logoAlt: document.identity.logoAlt,
    supportEmail: document.identity.supportEmail,
    contactPhone: document.identity.phone,
    address: document.identity.address,
    publicEmployerSignup: document.auth.publicEmployerSignup,
    modules: document.modules,
    faculties: document.campus.faculties,
    departments: document.campus.departments,
    levels: document.campus.levels,
    gradingScale: document.campus.gradingScale,
    industrialTrainingLabel: document.campus.industrialTrainingLabel,
    roleLabels: document.campus.roleLabels,
    nav: document.nav,
    auth: {
      loginTitle: document.auth.loginTitle,
      loginSubtitle: document.auth.loginSubtitle,
      registerTitle: document.auth.registerTitle,
      registerSubtitle: document.auth.registerSubtitle,
    },
    dashboard: {
      studentTitle: document.dashboardTitles.student,
      alumniTitle: document.dashboardTitles.alumni,
      employerTitle: document.dashboardTitles.employer,
      counsellorTitle: document.dashboardTitles.counsellor,
      adminTitle: document.dashboardTitles.casec_admin,
    },
    email: {
      senderName: document.email.senderName,
      footer: document.email.footer,
    },
    legal: document.legal,
  }
}

export const getLiveTheme = async () => {
  const document = await getPublishedDocument()
  return {
    ...schoolTheme,
    colors: {
      ...schoolTheme.colors,
      primary: document.theme.primary,
      primaryDark: document.theme.primaryDark,
      accent: document.theme.accent,
      navy: document.theme.sidebar,
      foreground: document.theme.text,
      background: document.theme.background,
      heading: document.theme.heading,
      footer: document.theme.footer,
      footerMuted: document.theme.footerMuted,
      footerHeading: document.theme.footerHeading,
      onPrimary: readableText(document.theme.primary),
      ring: document.theme.focusRing,
    },
    fonts: {
      sans: document.theme.fontFamily,
      display: document.theme.fontFamily,
    },
    radius: document.theme.radius,
    customCss: document.theme.customCss,
    darkMode: document.theme.darkMode,
    homepageSectionOrder: document.home.sectionOrder,
    homeHeroTitle: document.home.aboutTitle,
  }
}

export const getLiveSite = async () => {
  const document = await getPublishedDocument()
  return {
    document,
    school: await getLiveSchoolConfig(),
    theme: await getLiveTheme(),
    warnings: contrastWarnings(document),
  }
}

const persistPublished = async (actor: PortalAccount, document: OverlayDocument, action: string) => {
  const db = getDb()
  const current = await getPublishedDocument()
  const row = await readRow()
  const version = (row?.publishedVersion ?? 0) + 1
  await db
    .insert(overlayConfig)
    .values({
      id: "school",
      payload: document,
      draft: document,
      publishedVersion: version,
      updatedBy: actor.id,
    })
    .onConflictDoUpdate({
      target: overlayConfig.id,
      set: {
        payload: document,
        draft: document,
        publishedVersion: version,
        updatedAt: new Date(),
        updatedBy: actor.id,
      },
    })
  await db.insert(overlayVersions).values({
    version,
    payload: document,
    publishedBy: actor.id,
  })
  await writeAudit({
    actorAccountId: actor.id,
    actorUserId: actor.userId,
    action,
    entityType: "overlay",
    entityId: "school",
    previousValue: current,
    newValue: { version, document },
  })
  return { document, version, warnings: contrastWarnings(document) }
}

export const saveOverlayDraft = async (actor: PortalAccount, payload: unknown) => {
  requireWriter(actor)
  const merged = mergeOverlayDocument(await getDraftDocument(), payload)
  const document = parseOverlayDocument(applyPublishedHeaderFallback(merged, payload))
  const db = getDb()
  await db
    .insert(overlayConfig)
    .values({ id: "school", payload: await getPublishedDocument(), draft: document, updatedBy: actor.id })
    .onConflictDoUpdate({
      target: overlayConfig.id,
      set: { draft: document, updatedAt: new Date(), updatedBy: actor.id },
    })
  await writeAudit({
    actorAccountId: actor.id,
    actorUserId: actor.userId,
    action: "overlay.draft_saved",
    entityType: "overlay",
    entityId: "school",
    newValue: document,
  })
  return { document, warnings: contrastWarnings(document) }
}

export const publishOverlay = async (actor: PortalAccount, payload?: unknown) => {
  requireWriter(actor)
  const source = payload ?? (await getDraftDocument())
  const merged = mergeOverlayDocument(defaultOverlayDocument(), source)
  const document = parseOverlayDocument(applyPublishedHeaderFallback(merged, source))
  return persistPublished(actor, document, "overlay.published")
}

export const updateOverlay = async (actor: PortalAccount, payload: OverlayPayload) => {
  requireWriter(actor)
  const merged = mergeOverlayDocument(
    await getPublishedDocument(),
    payload.identity ? payload : legacyPatchToDocument(payload as Record<string, unknown>),
  )
  const document = parseOverlayDocument(applyPublishedHeaderFallback(merged, payload.identity ? payload : legacyPatchToDocument(payload as Record<string, unknown>)))
  const result = await persistPublished(actor, document, "overlay.updated")
  return {
    ...result.document,
    centreName: result.document.identity.centreName,
    shortName: result.document.identity.shortName,
    primaryColor: result.document.theme.primary,
  }
}

export const revertOverlay = async (actor: PortalAccount) => {
  requireWriter(actor)
  const db = getDb()
  const versions = await db.select().from(overlayVersions).orderBy(desc(overlayVersions.version)).limit(2)
  const previous = versions[1]
  if (!previous) {
    return persistPublished(actor, defaultOverlayDocument(), "overlay.reverted")
  }
  const document = parseOverlayDocument(
    mergeOverlayDocument(defaultOverlayDocument(), previous.payload),
  )
  return persistPublished(actor, document, "overlay.reverted")
}

export const resetOverlay = async (actor: PortalAccount) => {
  requireWriter(actor)
  return persistPublished(actor, defaultOverlayDocument(), "overlay.reset")
}

export const listOverlayVersions = async () => {
  const db = getDb()
  return db.select().from(overlayVersions).orderBy(desc(overlayVersions.version)).limit(20)
}
