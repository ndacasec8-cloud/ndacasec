import Link from "next/link"
import { getSchoolConfig } from "@/server/config/school"
import { requirePagePermission } from "@/server/auth/page-guards"
import { RoleShell } from "@/ui/role-shell"

export default async function AdminHomePage() {
  const session = await requirePagePermission("admin.access")
  const school = getSchoolConfig()
  return (
    <RoleShell title={school.dashboard.adminTitle}>
      <p>Centre operations for {session.account.fullName}.</p>
      <ul className="mt-4 list-disc pl-5">
        {session.permissions.includes("users.manage") ? (
          <li>
            <Link href="/admin/users" className="underline">
              Users
            </Link>
          </li>
        ) : null}
        {session.permissions.includes("users.manage") ? (
          <li>
            <Link href="/admin/profiles" className="underline">
              Profiles
            </Link>
          </li>
        ) : null}
        {session.permissions.includes("employers.manage") ? (
          <li>
            <Link href="/admin/employers" className="underline">
              Employers
            </Link>
          </li>
        ) : null}
        {session.permissions.includes("opportunities.manage") ? (
          <li>
            <Link href="/admin/opportunities" className="underline">
              Opportunities
            </Link>
          </li>
        ) : null}
        {session.permissions.includes("applications.oversee") ? (
          <li>
            <Link href="/admin/applications" className="underline">
              Applications
            </Link>
          </li>
        ) : null}
        {session.permissions.includes("users.manage") ? (
          <li>
            <Link href="/admin/verification" className="underline">
              Verification queue
            </Link>
          </li>
        ) : null}
        {session.permissions.includes("audit.read") ? (
          <li>
            <Link href="/admin/audit" className="underline">
              Audit trail
            </Link>
          </li>
        ) : null}
        {session.permissions.includes("settings.read") ? (
          <li>
            <Link href="/system/settings" className="underline">
              System settings
            </Link>
          </li>
        ) : null}
      </ul>
    </RoleShell>
  )
}
