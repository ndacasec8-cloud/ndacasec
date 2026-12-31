import { aboutContent } from "@/school/content/about"
import { contactContent } from "@/school/content/contact"
import { homeContent } from "@/school/content/home"
import { schoolConfig, type ModuleKey, type NavItem } from "@/school/school.config"
import { schoolTheme } from "@/school/theme"

export const getSchoolConfig = () => schoolConfig

export const getSchoolTheme = () => schoolTheme

export const getHomeContent = () => homeContent

export const getAboutContent = () => aboutContent

export const getContactContent = () => contactContent

export const isModuleEnabled = (moduleKey: ModuleKey): boolean =>
  schoolConfig.modules[moduleKey]

export const getPublicNav = (): NavItem[] =>
  schoolConfig.nav.filter((item) => !item.module || isModuleEnabled(item.module))
