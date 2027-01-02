import { isCentreAdmin } from "@/server/auth/roles"
import { getPortalSession } from "@/server/auth/session"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { SectionNav } from "@/ui/section-nav"

export const StudentAdminNav = async ({ current }: { current: string }) => {
  const session = await getPortalSession()
  if (!session || !isCentreAdmin(session.account.role)) return null
  const items = [
    { href: "/admin/students", label: "All students and graduates" },
    { href: "/admin/verification", label: "Verification" },
  ]
  return <SectionNav label="Students and graduates" current={current} items={items} />
}

export const EmployerAdminNav = async ({ current }: { current: string }) => {
  const session = await getPortalSession()
  if (!session || !isCentreAdmin(session.account.role)) return null
  return (
    <SectionNav
      label="Employers"
      current={current}
      items={[
        { href: "/admin/employers", label: "All employers" },
        { href: "/admin/employers?status=pending_review", label: "Waiting for review" },
      ]}
    />
  )
}

export const AnnouncementAdminNav = async ({ current }: { current: string }) => {
  const session = await getPortalSession()
  if (!session || !session.permissions.includes("content.manage")) return null
  const school = await getLiveSchoolConfig()
  return (
    <SectionNav
      label="Announcements"
      current={current}
      items={[
        { href: "/admin/content", label: "Notices" },
        { href: "/admin/stories", label: "Stories" },
        ...(school.modules.events ? [{ href: "/admin/events", label: "Events" }] : []),
        { href: "/admin/categories", label: "Categories" },
      ]}
    />
  )
}

export const ResourceAdminNav = async ({ current }: { current: string }) => {
  const session = await getPortalSession()
  if (!session || !session.permissions.includes("content.manage")) return null
  return (
    <SectionNav
      label="Career resources"
      current={current}
      items={[
        { href: "/admin/resources", label: "Resources" },
        { href: "/admin/categories", label: "Categories" },
      ]}
    />
  )
}
