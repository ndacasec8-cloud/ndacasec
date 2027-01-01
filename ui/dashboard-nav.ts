import type { Role } from "@/server/auth/roles"

export type DashboardNavItem = { href: string; label: string }

export const dashboardNav = (role: Role): DashboardNavItem[] => {
  if (role === "student") {
    return [
      { href: "/student", label: "Dashboard" },
      { href: "/counselling", label: "Appointments" },
      { href: "/opportunities", label: "Find Jobs" },
      { href: "/applications", label: "My Applications" },
      { href: "/events", label: "Events" },
      { href: "/resources", label: "Resources" },
      { href: "/cv", label: "RUN-LAS Forms" },
      { href: "/siwes", label: "Industrial training" },
      { href: "/student/profile", label: "My Profile" },
    ]
  }
  if (role === "alumni") {
    return [
      { href: "/alumni", label: "Dashboard" },
      { href: "/opportunities", label: "Find Jobs" },
      { href: "/applications", label: "My Applications" },
      { href: "/directory", label: "Alumni Connect" },
      { href: "/outcomes", label: "Outcomes" },
      { href: "/alumni/profile", label: "My Profile" },
    ]
  }
  if (role === "employer") {
    return [
      { href: "/employer", label: "Overview" },
      { href: "/employer/organisation", label: "Profile" },
      { href: "/employer/opportunities", label: "My Opportunities" },
      { href: "/employer/siwes", label: "Evaluations" },
    ]
  }
  if (role === "counsellor") {
    return [
      { href: "/counsellor", label: "Overview" },
      { href: "/counsellor/bookings", label: "Booking Requests" },
      { href: "/counsellor/cases", label: "Case notes" },
      { href: "/counsellor/clinic", label: "CV clinic" },
    ]
  }
  if (role === "system_admin") {
    return [
      { href: "/system", label: "Overview" },
      { href: "/system/settings", label: "Settings" },
      { href: "/system/roles", label: "Roles" },
      { href: "/system/customiser", label: "Customiser" },
      { href: "/admin/audit", label: "Audit trail" },
    ]
  }
  return [
    { href: "/admin", label: "Overview" },
    { href: "/admin/opportunities", label: "Opportunities" },
    { href: "/admin/content", label: "Events" },
    { href: "/admin/content", label: "Resources" },
    { href: "/admin/verification", label: "Verification" },
    { href: "/admin/employers", label: "Employers" },
    { href: "/admin/applications", label: "Applications" },
    { href: "/admin/siwes", label: "Industrial training" },
    { href: "/admin/users", label: "User Management" },
    { href: "/admin/reports", label: "Reports" },
    { href: "/admin/audit", label: "Audit trail" },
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
