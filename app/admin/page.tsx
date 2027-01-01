import Link from "next/link"
import { getSchoolConfig } from "@/server/config/school"
import { requirePagePermission } from "@/server/auth/page-guards"
import { getAdminDashboard } from "@/server/services/dashboard"
import { RoleShell } from "@/ui/role-shell"

export default async function AdminHomePage() {
  const session = await requirePagePermission("admin.access")
  const school = getSchoolConfig()
  const figures =
    session.account.role === "casec_admin" ? await getAdminDashboard(session.account) : null
  return (
    <RoleShell title={school.dashboard.adminTitle}>
      <p>Centre operations for {session.account.fullName}.</p>
      {figures ? (
        <dl className="mt-6 grid gap-3 md:grid-cols-3">
          <div className="rounded-[var(--radius)] border border-[var(--color-border)] p-4">
            <dt>Students</dt>
            <dd className="text-2xl font-semibold">{figures.students}</dd>
          </div>
          <div className="rounded-[var(--radius)] border border-[var(--color-border)] p-4">
            <dt>Alumni</dt>
            <dd className="text-2xl font-semibold">{figures.alumni}</dd>
          </div>
          <div className="rounded-[var(--radius)] border border-[var(--color-border)] p-4">
            <dt>Employers</dt>
            <dd className="text-2xl font-semibold">{figures.employers}</dd>
          </div>
          <div className="rounded-[var(--radius)] border border-[var(--color-border)] p-4">
            <dt>Published opportunities</dt>
            <dd className="text-2xl font-semibold">{figures.publishedOpportunities}</dd>
          </div>
          <div className="rounded-[var(--radius)] border border-[var(--color-border)] p-4">
            <dt>Listings awaiting review</dt>
            <dd className="text-2xl font-semibold">{figures.pendingListings}</dd>
          </div>
          <div className="rounded-[var(--radius)] border border-[var(--color-border)] p-4">
            <dt>Applications</dt>
            <dd className="text-2xl font-semibold">{figures.applications}</dd>
          </div>
        </dl>
      ) : null}
      <ul className="mt-6 list-disc pl-5">
        {session.permissions.includes("users.manage") ? (
          <li>
            <Link href="/admin/users" className="underline">
              Users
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
        {session.permissions.includes("content.manage") ? (
          <li>
            <Link href="/admin/content" className="underline">
              Content
            </Link>
          </li>
        ) : null}
        {session.permissions.includes("users.manage") ? (
          <li>
            <Link href="/admin/verification" className="underline">
              Verification
            </Link>
          </li>
        ) : null}
        {session.account.role === "casec_admin" ? (
          <li>
            <Link href="/admin/siwes" className="underline">
              Industrial training
            </Link>
          </li>
        ) : null}
        {session.permissions.includes("reports.read") ? (
          <li>
            <Link href="/admin/reports" className="underline">
              Reports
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
      </ul>
    </RoleShell>
  )
}
