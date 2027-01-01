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

export type DashboardNavItem = { href: string; label: string; icon: DashboardIcon }

export const applySidebarLabels = (
  nav: DashboardNavItem[],
  overlay: { href: string; label: string }[] = [],
): DashboardNavItem[] => {
  const remaining = overlay.map((item) => ({ ...item }))
  return nav.map((item) => {
    const index = remaining.findIndex((entry) => entry.href === item.href)
    if (index === -1) return item
    const [match] = remaining.splice(index, 1)
    return { ...item, label: match.label }
  })
}

export const dashboardNav = (role: Role): DashboardNavItem[] => {
  if (role === "student") {
    return [
      { href: "/student", label: "Dashboard", icon: "dashboard" },
      { href: "/counselling", label: "Appointments", icon: "bookings" },
      { href: "/opportunities", label: "Find Jobs", icon: "jobs" },
      { href: "/applications", label: "My Applications", icon: "applications" },
      { href: "/events", label: "Events", icon: "events" },
      { href: "/resources", label: "Resources", icon: "resources" },
      { href: "/cv", label: "RUN-LAS Forms", icon: "applications" },
      { href: "/siwes", label: "Industrial training", icon: "training" },
      { href: "/student/profile", label: "My Profile", icon: "profile" },
    ]
  }
  if (role === "alumni") {
    return [
      { href: "/alumni", label: "Dashboard", icon: "dashboard" },
      { href: "/opportunities", label: "Find Jobs", icon: "jobs" },
      { href: "/applications", label: "My Applications", icon: "applications" },
      { href: "/directory", label: "Alumni Connect", icon: "directory" },
      { href: "/outcomes", label: "Outcomes", icon: "outcomes" },
      { href: "/alumni/profile", label: "My Profile", icon: "profile" },
    ]
  }
  if (role === "employer") {
    return [
      { href: "/employer", label: "Overview", icon: "dashboard" },
      { href: "/employer/organisation", label: "Profile", icon: "profile" },
      { href: "/employer/opportunities", label: "My Opportunities", icon: "jobs" },
      { href: "/employer/siwes", label: "Evaluations", icon: "training" },
    ]
  }
  if (role === "counsellor") {
    return [
      { href: "/counsellor", label: "Overview", icon: "dashboard" },
      { href: "/counsellor/bookings", label: "Booking Requests", icon: "bookings" },
      { href: "/counsellor/cases", label: "Case notes", icon: "users" },
      { href: "/counsellor/clinic", label: "CV clinic", icon: "clinic" },
    ]
  }
  if (role === "system_admin") {
    return [
      { href: "/system", label: "Overview", icon: "dashboard" },
      { href: "/admin/users", label: "Users", icon: "users" },
      { href: "/system/settings", label: "Settings", icon: "settings" },
      { href: "/system/roles", label: "Roles", icon: "roles" },
      { href: "/system/customiser", label: "Customiser", icon: "settings" },
      { href: "/admin/audit", label: "Audit trail", icon: "audit" },
    ]
  }
  return [
    { href: "/admin", label: "Overview", icon: "dashboard" },
    { href: "/admin/opportunities", label: "Opportunities", icon: "jobs" },
    { href: "/admin/content", label: "Events", icon: "events" },
    { href: "/admin/content", label: "Resources", icon: "resources" },
    { href: "/admin/verification", label: "Verification", icon: "verify" },
    { href: "/admin/employers", label: "Employers", icon: "users" },
    { href: "/admin/applications", label: "Applications", icon: "applications" },
    { href: "/admin/siwes", label: "Industrial training", icon: "training" },
    { href: "/admin/users", label: "User Management", icon: "users" },
    { href: "/admin/reports", label: "Reports", icon: "reports" },
    { href: "/admin/audit", label: "Audit trail", icon: "audit" },
  ]
}

export const portalTitle = (role: Role): string => {
  if (role === "employer") return "Employer Portal"
  if (role === "student") return "Student Portal"
  if (role === "alumni") return "Alumni Portal"
  if (role === "counsellor") return "Counsellor Portal"
  if (role === "system_admin") return "System Portal"
  return "Admin Portal"
}
