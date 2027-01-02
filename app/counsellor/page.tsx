import { CalendarCheck, FileText } from "lucide-react"
import { requirePageRole } from "@/server/auth/page-guards"
import { getRoleDashboard } from "@/server/services/dashboard"
import { listAnnouncements } from "@/server/services/content"
import { listStaffBookings } from "@/server/services/counselling"
import { AnnouncementsPanel } from "@/ui/announcements-panel"
import { Button } from "@/ui/button"
import { RoleShell } from "@/ui/role-shell"
import { SectionCard } from "@/ui/section-card"
import { StatCard } from "@/ui/stat-card"
import { StatusBadge } from "@/ui/status-badge"

export default async function CounsellorHomePage() {
  const session = await requirePageRole(["counsellor"])
  const figures = await getRoleDashboard(session.account)
  const bookings = await listStaffBookings(session.account)
  const announcements = await listAnnouncements("counsellor").catch(() => [])
  const pending = "pendingBookings" in figures ? Number(figures.pendingBookings ?? 0) : 0
  const clinic = "clinicQueue" in figures ? Number(figures.clinicQueue ?? 0) : 0
  return (
    <RoleShell
      title="Overview"
      description="Pending counselling bookings and CVs waiting in the clinic."
    >
      <div className="space-y-6">
        <AnnouncementsPanel
          userKey={session.account.id}
          items={announcements.map((item) => ({
            id: item.id,
            title: item.title,
            body: item.body,
            createdAt: item.createdAt.toISOString(),
            href: item.linkUrl,
          }))}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard label="Pending bookings" value={pending} href="/counsellor/bookings?status=pending" icon={<CalendarCheck size={20} aria-hidden="true" />} />
          <StatCard label="Clinic queue" value={clinic} icon={<FileText size={20} aria-hidden="true" />} />
        </div>
        <SectionCard title="Booking requests" href="/counsellor/bookings">
          {bookings.length === 0 ? (
            <>
              <p className="type-help py-6 text-center">No booking requests</p>
              <div className="flex justify-center">
                <Button href="/counsellor/bookings">Open request queue</Button>
              </div>
            </>
          ) : (
            <ul className="divide-y divide-[var(--color-border)]">
              {bookings.slice(0, 5).map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-3 py-3">
                  <p className="text-sm font-medium text-[var(--color-heading)]">{row.purpose}</p>
                  <StatusBadge status={row.status} />
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </RoleShell>
  )
}
