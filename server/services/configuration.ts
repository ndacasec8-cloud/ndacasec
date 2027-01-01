import { aboutContent } from "@/school/content/about"
import { contactContent } from "@/school/content/contact"
import { faqContent } from "@/school/content/faq"
import { homeContent } from "@/school/content/home"
import { runLasContent } from "@/school/content/run-las"
import { schoolConfig, type ModuleKey, type NavItem } from "@/school/school.config"
import { schoolTheme } from "@/school/theme"
import { MODULE_SETTING_KEYS } from "@/server/config/settings-defaults"
import { getAllSettings } from "@/server/services/settings"

export const getSchoolConfig = () => schoolConfig
export const getSchoolTheme = () => schoolTheme
export const getHomeContent = () => homeContent
export const getAboutContent = () => aboutContent
export const getContactContent = () => contactContent
export const getFaqContent = () => faqContent
export const getRunLasContent = () => runLasContent

export const getLiveHomeContent = async () => (await import("@/server/services/overlay")).getPublishedDocument().then((document) => document.home)
export const getLiveAboutContent = async () => (await import("@/server/services/overlay")).getPublishedDocument().then((document) => document.pages)
export const getLivePages = async () => (await import("@/server/services/overlay")).getPublishedDocument().then((document) => document.pages)

export const isModuleEnabled = async (moduleKey: ModuleKey): Promise<boolean> => {
  const { getLiveSchoolConfig } = await import("@/server/services/overlay")
  const live = await getLiveSchoolConfig()
  const overlayEnabled = live.modules[moduleKey]
  if (!overlayEnabled) {
    return false
  }
  const settingKey = MODULE_SETTING_KEYS[moduleKey]
  if (!settingKey) {
    return true
  }
  try {
    const settings = await getAllSettings()
    return Boolean(settings[settingKey])
  } catch {
    return overlayEnabled
  }
}

export const getPublicNav = async (): Promise<NavItem[]> => {
  const items: NavItem[] = []
  const { getLiveSchoolConfig } = await import("@/server/services/overlay")
  const live = await getLiveSchoolConfig()
  for (const item of live.nav) {
    if (!item.module || (await isModuleEnabled(item.module))) {
      items.push(item)
    }
  }
  return items
}

export const requireModule = async (moduleKey: ModuleKey): Promise<void> => {
  if (!(await isModuleEnabled(moduleKey))) {
    throw new Error("Module is turned off")
  }
}
