import Link from "next/link"
import { Briefcase, CalendarCheck, ClipboardList, FileText, GraduationCap, Users } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import { getAdminDashboard } from "@/server/services/dashboard"
import { listAdminOpportunities } from "@/server/services/opportunities"
import { listStaffBookings } from "@/server/services/counselling"
import { RoleShell } from "@/ui/role-shell"
import { SectionCard } from "@/ui/section-card"
import { StatCard } from "@/ui/stat-card"
import { StatusBadge } from "@/ui/status-badge"

export default async function AdminHomePage() {
  const session = await requirePagePermission("admin.access")
  const figures =
    session.account.role === "casec_admin" ? await getAdminDashboard(session.account) : null
  const listings =
    session.account.role === "casec_admin" ? (await listAdminOpportunities()).slice(0, 5) : []
  const bookings =
    session.account.role === "casec_admin"
      ? (await listStaffBookings(session.account).catch(() => [])).slice(0, 4)
      : []

  return (
    <RoleShell title="Overview">
      <div className="space-y-6">
        {figures ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Link href="/admin/opportunities" className="block transition hover:opacity-90">
              <StatCard label="Published opportunities" value={figures.publishedOpportunities} icon={<Briefcase size={20} aria-hidden="true" />} />
            </Link>
            <Link href="/admin/opportunities" className="block transition hover:opacity-90">
              <StatCard label="Listings awaiting review" value={figures.pendingListings} icon={<ClipboardList size={20} aria-hidden="true" />} />
            </Link>
            <Link href="/admin/users" className="block transition hover:opacity-90">
              <StatCard label="Registered students" value={figures.students} icon={<Users size={20} aria-hidden="true" />} />
            </Link>
            <Link href="/admin/users" className="block transition hover:opacity-90">
              <StatCard label="Registered alumni" value={figures.alumni} icon={<GraduationCap size={20} aria-hidden="true" />} />
            </Link>
            <Link href="/admin/applications" className="block transition hover:opacity-90">
              <StatCard label="Applications" value={figures.applications} icon={<ClipboardList size={20} aria-hidden="true" />} />
            </Link>
            <Link href="/admin/employers" className="block transition hover:opacity-90">
              <StatCard label="Employers" value={figures.employers} icon={<Users size={20} aria-hidden="true" />} />
            </Link>
            <Link href="/admin/employers" className="block transition hover:opacity-90">
              <StatCard label="Pending employers" value={figures.pendingEmployers} icon={<Users size={20} aria-hidden="true" />} />
            </Link>
            <Link href="/counsellor/bookings" className="block transition hover:opacity-90">
              <StatCard label="Counselling load" value={figures.counsellingLoad} icon={<CalendarCheck size={20} aria-hidden="true" />} />
            </Link>
            <Link href="/admin/verification" className="block transition hover:opacity-90">
              <StatCard label="Verification queue" value={figures.pendingVerifications} icon={<ClipboardList size={20} aria-hidden="true" />} />
            </Link>
            <Link href="/admin/siwes" className="block transition hover:opacity-90">
              <StatCard label="Training queue" value={figures.siwesQueue} icon={<GraduationCap size={20} aria-hidden="true" />} />
            </Link>
            <Link href="/counsellor/clinic" className="block transition hover:opacity-90">
              <StatCard label="CV clinic queue" value={figures.clinicQueue} icon={<FileText size={20} aria-hidden="true" />} />
            </Link>
          </div>
        ) : (
          <p className="text-sm text-gray-600">System administration is available from the sidebar.</p>
        )}
        {session.account.role === "casec_admin" && figures ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <SectionCard title="Recent opportunities" href="/admin/opportunities">
              {listings.length === 0 ? (
                <p className="py-6 text-center text-sm text-gray-400">No recent opportunities</p>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {listings.map((row) => (
                    <li key={row.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-gray-800">{row.title}</p>
                        <p className="mt-0.5 text-xs text-gray-500">{row.deadline.toISOString().slice(0, 10)}</p>
                      </div>
                      <StatusBadge status={row.status} />
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
            <SectionCard title="Booking requests" href="/counsellor/bookings">
              {bookings.length === 0 ? (
                <p className="py-6 text-center text-sm text-gray-400">No pending bookings</p>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {bookings.map((row) => (
                    <li key={row.id} className="flex items-center justify-between gap-3 py-3">
                      <p className="truncate text-sm font-medium text-gray-800">{row.purpose}</p>
                      <StatusBadge status={row.status} />
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
            <SectionCard title="Recent portal activity" href="/admin/audit">
              {figures.recent.length === 0 ? (
                <p className="py-6 text-center text-sm text-gray-400">No recent activity</p>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {figures.recent.slice(0, 6).map((row) => (
                    <li key={row.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate font-mono text-xs font-medium text-gray-800">{row.action}</p>
                        <p className="truncate text-xs text-gray-500">{row.entityType}</p>
                      </div>
                      <span className="shrink-0 text-[11px] text-gray-400">
                        {row.occurredAt.toISOString().slice(11, 16)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>
        ) : null}
      </div>
    </RoleShell>
  )
}
