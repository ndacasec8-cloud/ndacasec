import type { ModuleKey, NavItem } from "@/school/school.config"

export type FooterLink = { href: string; label: string }

const navLabel = (nav: NavItem[], href: string, fallback: string) =>
  nav.find((item) => item.href === href)?.label ?? fallback

export const audienceFooterLinks = (input: {
  nav: NavItem[]
  modules: Record<ModuleKey, boolean>
  employerSignup: boolean
}): FooterLink[] => {
  const links: FooterLink[] = []
  if (input.modules.opportunities) {
    links.push({ href: "/opportunities", label: navLabel(input.nav, "/opportunities", "Find jobs") })
  }
  links.push({ href: "/register", label: "Register" })
  if (input.modules.resources) {
    links.push({ href: "/resources", label: navLabel(input.nav, "/resources", "Career resources") })
  }
  if (input.modules.events) {
    links.push({ href: "/events", label: navLabel(input.nav, "/events", "Events") })
  }
  if (input.modules.alumni) {
    links.push({ href: "/alumni-connect", label: navLabel(input.nav, "/alumni-connect", "Alumni Connect") })
  }
  if (input.employerSignup) {
    links.push({ href: "/register", label: "Employer sign up" })
  }
  return links
}

export const fillFooterLine = (
  template: string,
  values: { year: number; centreName: string; schoolName: string; shortName: string },
) =>
  template
    .replaceAll("{year}", String(values.year))
    .replaceAll("{centreName}", values.centreName)
    .replaceAll("{schoolName}", values.schoolName)
    .replaceAll("{shortName}", values.shortName)

export const telHref = (phone: string) => {
  const digits = phone.replace(/[^\d+]/g, "")
  if (!digits) return ""
  if (digits.startsWith("+")) return `tel:${digits}`
  if (digits.startsWith("0") && digits.length >= 10) return `tel:+234${digits.slice(1)}`
  return `tel:${digits}`
}

export type SocialIconKind = "facebook" | "instagram" | "linkedin" | "youtube" | "twitter" | "link"

export const socialIconKind = (label: string, href: string): SocialIconKind => {
  const haystack = `${label} ${href}`.toLowerCase()
  if (haystack.includes("facebook") || haystack.includes("fb.com")) return "facebook"
  if (haystack.includes("instagram")) return "instagram"
  if (haystack.includes("linkedin")) return "linkedin"
  if (haystack.includes("youtube") || haystack.includes("youtu.be")) return "youtube"
  if (haystack.includes("twitter") || haystack.includes("x.com")) return "twitter"
  return "link"
}
