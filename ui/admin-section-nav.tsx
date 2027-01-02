import { isCentreAdmin } from "@/server/auth/roles"
import { getPortalSession } from "@/server/auth/session"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { SectionNav } from "@/ui/section-nav"

export const StudentAdminNav = async ({ current }: { current: string }) => {
  const session = await getPortalSession()
  if (!session || !isCentreAdmin(session.account.role)) return null
  const school = await getLiveSchoolConfig()
  const items = [
    { href: "/admin/students", label: "All students and graduates" },
    { href: "/admin/verification", label: "Verification" },
    { href: "/admin/privacy", label: "Directory and privacy" },
    { href: "/admin/mentoring", label: "Mentoring reports" },
    ...(school.modules.siwes ? [{ href: "/admin/siwes", label: "Industrial training" }] : []),
    ...(school.modules.traineeSeasons ? [{ href: "/admin/seasons", label: "Trainee seasons" }] : []),
    ...(school.modules.counselling
      ? [
          { href: "/counsellor/bookings", label: "Counselling" },
          { href: "/counsellor/cases", label: "Case notes" },
        ]
      : []),
    ...(school.modules.cvClinic ? [{ href: "/counsellor/clinic", label: "CV clinic" }] : []),
    { href: "/admin/readiness", label: "Readiness and outcomes" },
    { href: "/admin/migration", label: "Data migration" },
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
