import type { Permission } from "@/server/auth/permissions"
import type { Role } from "@/server/auth/roles"

export type DashboardIcon =
  | "dashboard"
  | "jobs"
  | "events"
  | "resources"
  | "applications"
  | "bookings"
  | "users"
  | "profile"
  | "reports"
  | "audit"
  | "settings"
  | "verify"
  | "training"
  | "clinic"
  | "directory"
  | "outcomes"
  | "roles"

export type DashboardNavItem = {
  href: string
  label: string
  icon: DashboardIcon
  permission?: Permission
  module?: "opportunities" | "events" | "resources" | "counselling" | "siwes" | "alumni" | "cvClinic" | "traineeSeasons"
}

export type DashboardNavGroup = { heading: string; items: DashboardNavItem[] }

const LEGACY_SIDEBAR_LABELS: Record<string, string> = {
  "/admin": "Overview",
  "/admin/opportunities": "Opportunities",
  "/admin/content": "Content & Notices",
  "/admin/resources": "Resources",
  "/admin/reports": "Reports",
}

const sidebarLabel = (href: string, stored: string, fallback: string) =>
  stored === LEGACY_SIDEBAR_LABELS[href] ? fallback : stored

export const applySidebarLabels = (
  nav: DashboardNavItem[],
  overlay: { href: string; label: string }[] = [],
): DashboardNavItem[] => {
  const remaining = overlay.map((item) => ({ ...item }))
  const labelled = nav.map((item) => {
    const index = remaining.findIndex((entry) => entry.href === item.href)
    if (index === -1) return item
    const [match] = remaining.splice(index, 1)
    return { ...item, label: sidebarLabel(item.href, match.label, item.label) }
  })
  const defaults = new Map(nav.map((item) => [item.href, item.label]))
  return labelled.map((item, index) => {
    const clash = labelled.some((other, otherIndex) => otherIndex !== index && other.label === item.label)
    const fallback = defaults.get(item.href)
    return clash && fallback && fallback !== item.label ? { ...item, label: fallback } : item
  })
}

export const dashboardNav = (role: Role): DashboardNavItem[] => {
  if (role === "student") {
    return [
      { href: "/student", label: "Dashboard", icon: "dashboard" },
      { href: "/counselling", label: "Appointments", icon: "bookings", module: "counselling" },
      { href: "/opportunities", label: "Find Jobs", icon: "jobs", module: "opportunities" },
      { href: "/saved-jobs", label: "Saved jobs", icon: "jobs", module: "opportunities" },
      { href: "/recommendations", label: "Recommendations", icon: "jobs", module: "opportunities" },
      { href: "/applications", label: "My Applications", icon: "applications" },
      { href: "/events", label: "Events", icon: "events", module: "events" },
      { href: "/resources", label: "Resources", icon: "resources", module: "resources" },
      { href: "/cv", label: "CV builder", icon: "applications" },
      { href: "/cv-clinic", label: "CV clinic", icon: "clinic", module: "cvClinic" },
      { href: "/siwes", label: "Industrial training", icon: "training", module: "siwes" },
      { href: "/seasons", label: "Trainee seasons", icon: "jobs", module: "traineeSeasons" },
      { href: "/directory", label: "Alumni Connect", icon: "directory", module: "alumni" },
      { href: "/connections", label: "My connections", icon: "directory", module: "alumni" },
      { href: "/mentorship", label: "Mentorship", icon: "directory", module: "alumni" },
      { href: "/student/profile", label: "My Profile", icon: "profile" },
      { href: "/account", label: "Account", icon: "settings" },
    ]
  }
  if (role === "alumni") {
    return [
      { href: "/alumni", label: "Dashboard", icon: "dashboard" },
      { href: "/counselling", label: "Appointments", icon: "bookings", module: "counselling" },
      { href: "/opportunities", label: "Find Jobs", icon: "jobs", module: "opportunities" },
      { href: "/saved-jobs", label: "Saved jobs", icon: "jobs", module: "opportunities" },
      { href: "/recommendations", label: "Recommendations", icon: "jobs", module: "opportunities" },
      { href: "/applications", label: "My Applications", icon: "applications" },
      { href: "/events", label: "Events", icon: "events", module: "events" },
      { href: "/resources", label: "Resources", icon: "resources", module: "resources" },
      { href: "/cv", label: "CV builder", icon: "applications" },
      { href: "/cv-clinic", label: "CV clinic", icon: "clinic", module: "cvClinic" },
      { href: "/seasons", label: "Trainee seasons", icon: "jobs", module: "traineeSeasons" },
      { href: "/directory", label: "Alumni Connect", icon: "directory", module: "alumni" },
      { href: "/connections", label: "My connections", icon: "directory", module: "alumni" },
      { href: "/mentorship", label: "Mentorship", icon: "directory", module: "alumni" },
      { href: "/outcomes", label: "Outcomes", icon: "outcomes" },
      { href: "/alumni/profile", label: "My Profile", icon: "profile" },
      { href: "/account", label: "Account", icon: "settings" },
    ]
  }
  if (role === "employer") {
    return [
      { href: "/employer", label: "Overview", icon: "dashboard" },
      { href: "/employer/organisation", label: "Profile", icon: "profile" },
      { href: "/employer/opportunities", label: "My Opportunities", icon: "jobs", module: "opportunities" },
      { href: "/employer/applications", label: "All applicants", icon: "applications", module: "opportunities" },
      { href: "/employer/siwes", label: "Evaluations", icon: "training", module: "siwes" },
      { href: "/account", label: "Account", icon: "settings" },
    ]
  }
  if (role === "counsellor") {
    return [
      { href: "/counsellor", label: "Overview", icon: "dashboard" },
      { href: "/counsellor/bookings", label: "Booking Requests", icon: "bookings", module: "counselling" },
      { href: "/counsellor/cases", label: "Case notes", icon: "users", module: "counselling" },
      { href: "/counsellor/clinic", label: "CV clinic", icon: "clinic", module: "cvClinic" },
      { href: "/mentorship", label: "Mentorship", icon: "directory", module: "alumni" },
    ]
  }
  return dashboardNavGroups(role).flatMap((group) => group.items)
}

const operationalGroups = (dashboardHref: string): DashboardNavGroup[] => [
  {
    heading: "Overview",
    items: [{ href: dashboardHref, label: "Dashboard", icon: "dashboard", permission: "admin.access" }],
  },
  {
    heading: "Career services management",
    items: [
      { href: "/admin/students", label: "Students & Graduates", icon: "profile", permission: "users.manage" },
      { href: "/admin/employers", label: "Employers", icon: "users", permission: "employers.manage" },
      { href: "/admin/opportunities", label: "Career Opportunities", icon: "jobs", permission: "opportunities.manage", module: "opportunities" },
      { href: "/admin/applications", label: "Applications", icon: "applications", permission: "applications.oversee" },
      { href: "/admin/documents", label: "Documents", icon: "resources", permission: "users.manage" },
      { href: "/counsellor/bookings", label: "Counselling", icon: "bookings", permission: "booking.manage", module: "counselling" },
      { href: "/counsellor/cases", label: "Case notes", icon: "users", permission: "case_note.write", module: "counselling" },
      { href: "/counsellor/clinic", label: "CV clinic", icon: "clinic", permission: "clinic.review", module: "cvClinic" },
      { href: "/admin/mentoring", label: "Mentoring", icon: "directory", permission: "users.manage", module: "alumni" },
      { href: "/admin/siwes", label: "Industrial training", icon: "training", permission: "users.manage", module: "siwes" },
      { href: "/admin/seasons", label: "Trainee seasons", icon: "jobs", permission: "users.manage", module: "traineeSeasons" },
    ],
  },
  {
    heading: "Communication & resources",
    items: [
      { href: "/admin/content", label: "Announcements", icon: "events", permission: "content.manage" },
      { href: "/admin/stories", label: "Success stories", icon: "directory", permission: "content.manage" },
      { href: "/admin/events", label: "Events", icon: "events", permission: "content.manage", module: "events" },
      { href: "/admin/resources", label: "Career Resources", icon: "resources", permission: "content.manage", module: "resources" },
      { href: "/admin/notifications", label: "Notifications", icon: "events", permission: "content.manage" },
      { href: "/admin/enquiries", label: "Support & Enquiries", icon: "users", permission: "content.manage" },
      { href: "/admin/newsletter", label: "Newsletter", icon: "events", permission: "content.manage" },
    ],
  },
  {
    heading: "Reporting",
    items: [
      { href: "/admin/reports", label: "Reports & Analytics", icon: "reports", permission: "reports.read" },
      { href: "/admin/readiness", label: "Readiness & outcomes", icon: "outcomes", permission: "reports.read" },
      { href: "/admin/monitoring", label: "System Monitoring", icon: "reports", permission: "reports.read" },
    ],
  },
]

export const dashboardNavGroups = (role: Role): DashboardNavGroup[] => {
  const configuration: DashboardNavItem[] = [
    { href: "/admin/privacy", label: "Directory & privacy", icon: "directory", permission: "users.manage" },
    { href: "/admin/migration", label: "Data migration", icon: "settings", permission: "users.manage" },
  ]
  if (role === "casec_admin") {
    return [
      ...operationalGroups("/admin"),
      { heading: "System administration", items: configuration },
    ]
  }
  if (role === "system_admin") {
    return [
      ...operationalGroups("/admin"),
      {
        heading: "System administration",
        items: [
          { href: "/admin/users", label: "Users", icon: "users", permission: "users.manage" },
          ...configuration,
          { href: "/system/settings", label: "Settings", icon: "settings", permission: "settings.write" },
          { href: "/system/roles", label: "Roles & Permissions", icon: "roles", permission: "roles.manage" },
          { href: "/system/customiser", label: "Customiser", icon: "settings", permission: "settings.write" },
          { href: "/admin/audit", label: "Audit Trail", icon: "audit", permission: "audit.read" },
          { href: "/system/backup", label: "Backup & Recovery", icon: "settings", permission: "settings.write" },
        ],
      },
    ]
  }
  return [{ heading: "", items: dashboardNav(role) }]
}

export const reconcileSidebar = (
  role: Role,
  stored: { href: string; label: string }[] = [],
): { href: string; label: string }[] => {
  const labels = new Map(stored.map((item) => [item.href, item.label]))
  return dashboardNav(role).map((item) => {
    const stored = labels.get(item.href)
    return { href: item.href, label: stored ? sidebarLabel(item.href, stored, item.label) : item.label }
  })
}

export const portalTitle = (role: Role): string => {
  if (role === "employer") return "Employer Portal"
  if (role === "student") return "Student Portal"
  if (role === "alumni") return "Alumni Portal"
  if (role === "counsellor") return "Counsellor Portal"
  if (role === "system_admin") return "System Portal"
  return "Admin Portal"
}
