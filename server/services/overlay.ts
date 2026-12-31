import { eq } from "drizzle-orm"
import { schoolConfig, type SchoolConfig } from "@/school/school.config"
import { schoolTheme } from "@/school/theme"
import { getDb } from "@/server/db/client"
import { overlayConfig } from "@/server/db/schema"
import { writeAudit } from "@/server/services/audit"
import type { PortalAccount } from "@/server/services/accounts"

export type OverlayPayload = {
  centreName?: string
  shortName?: string
  logoSrc?: string
  logoAlt?: string
  supportEmail?: string
  primaryColor?: string
  modules?: Partial<SchoolConfig["modules"]>
  departments?: string[]
  nav?: SchoolConfig["nav"]
  homeHeroTitle?: string
  customCss?: string
  darkMode?: boolean
  homepageSectionOrder?: string[]
  dashboardAdminTitle?: string
}

export const getOverlayPayload = async (): Promise<OverlayPayload> => {
  try {
    const db = getDb()
    const [row] = await db.select().from(overlayConfig).where(eq(overlayConfig.id, "school"))
    return ((row?.payload as OverlayPayload) ?? {}) as OverlayPayload
  } catch {
    return {}
  }
}

export const getLiveSchoolConfig = async (): Promise<SchoolConfig> => {
  const overlay = await getOverlayPayload()
  return {
    ...schoolConfig,
    centreName: overlay.centreName ?? schoolConfig.centreName,
    shortName: overlay.shortName ?? schoolConfig.shortName,
    logoSrc: overlay.logoSrc ?? schoolConfig.logoSrc,
    logoAlt: overlay.logoAlt ?? schoolConfig.logoAlt,
    supportEmail: overlay.supportEmail ?? schoolConfig.supportEmail,
    modules: { ...schoolConfig.modules, ...(overlay.modules ?? {}) },
    departments: overlay.departments ?? schoolConfig.departments,
    nav: overlay.nav ?? schoolConfig.nav,
    dashboard: {
      ...schoolConfig.dashboard,
      adminTitle: overlay.dashboardAdminTitle ?? schoolConfig.dashboard.adminTitle,
    },
  }
}

export const getLiveTheme = async () => {
  const overlay = await getOverlayPayload()
  return {
    ...schoolTheme,
    colors: {
      ...schoolTheme.colors,
      primary: overlay.primaryColor ?? schoolTheme.colors.primary,
      ring: overlay.primaryColor ?? schoolTheme.colors.ring,
    },
    customCss: overlay.customCss ?? "",
    darkMode: Boolean(overlay.darkMode),
    homepageSectionOrder: overlay.homepageSectionOrder ?? ["hero", "roles", "announcements"],
    homeHeroTitle: overlay.homeHeroTitle,
  }
}

export const updateOverlay = async (actor: PortalAccount, payload: OverlayPayload) => {
  if (actor.role !== "system_admin" && actor.role !== "casec_admin") {
    throw new Error("Overlay not found")
  }
  const db = getDb()
  const current = await getOverlayPayload()
  const next = { ...current, ...payload }
  await db
    .insert(overlayConfig)
    .values({ id: "school", payload: next, updatedBy: actor.id })
    .onConflictDoUpdate({
      target: overlayConfig.id,
      set: { payload: next, updatedAt: new Date(), updatedBy: actor.id },
    })
  await writeAudit({
    actorAccountId: actor.id,
    actorUserId: actor.userId,
    action: "overlay.updated",
    entityType: "overlay",
    entityId: "school",
    previousValue: current,
    newValue: next,
  })
  return next
}
