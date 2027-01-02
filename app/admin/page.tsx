import type { ReactNode } from "react"
import { redirect } from "next/navigation"
import {
  BadgeCheck,
  Briefcase,
  Building2,
  CalendarCheck,
  ClipboardList,
  FileText,
  GraduationCap,
  HardHat,
  Inbox,
  Users,
} from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import { ROLE_HOME } from "@/server/auth/roles"
import { getAdminDashboard } from "@/server/services/dashboard"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { AuditList } from "@/ui/audit-list"
import { RoleShell } from "@/ui/role-shell"
import { SectionCard } from "@/ui/section-card"
import { StatCard } from "@/ui/stat-card"

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <section>
    <h2 className="mb-3 text-base font-semibold text-[var(--color-heading)]">{title}</h2>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">{children}</div>
  </section>
)

export default async function AdminHomePage() {
  const session = await requirePagePermission("admin.access")
  if (session.account.role !== "casec_admin" && session.account.role !== "system_admin") {
    redirect(ROLE_HOME[session.account.role])
  }
  const [figures, { roleLabels }] = await Promise.all([
    getAdminDashboard(session.account),
    getLiveSchoolConfig(),
  ])
  const { available } = figures

  return (
    <RoleShell
      title="Overview"
      description="What needs your attention today, and how many people use the portal. Select a card with an arrow to open it."
    >
      <div className="space-y-8">
        <Group title="Waiting for you">
          <StatCard label="Employers to review" value={figures.pendingEmployers} href="/admin/employers?status=pending_review" icon={<Building2 size={20} aria-hidden="true" />} />
          <StatCard label="Opportunities to review" value={figures.pendingListings} href="/admin/opportunities?status=pending_review" icon={<Inbox size={20} aria-hidden="true" />} />
          {available.verification ? (
            <StatCard label="People to verify" value={figures.pendingVerifications} href="/admin/verification" icon={<BadgeCheck size={20} aria-hidden="true" />} />
          ) : null}
          {available.counselling ? (
            <StatCard label="Bookings waiting for a counsellor" value={figures.counsellingLoad} href="/counsellor/bookings?status=pending" icon={<CalendarCheck size={20} aria-hidden="true" />} />
          ) : null}
          {available.siwes ? (
            <StatCard label="Industrial training requests" value={figures.siwesQueue} href="/admin/siwes" icon={<HardHat size={20} aria-hidden="true" />} />
          ) : null}
          {available.clinic ? (
            <StatCard label="CVs waiting in the clinic" value={figures.clinicQueue} href="/counsellor/clinic" icon={<FileText size={20} aria-hidden="true" />} />
          ) : null}
        </Group>
        <Group title="Career services">
          <StatCard label="Students and graduates" value={figures.students + figures.alumni} href="/admin/students" icon={<GraduationCap size={20} aria-hidden="true" />} />
          <StatCard label="Employers" value={figures.organisations} href="/admin/employers" icon={<Building2 size={20} aria-hidden="true" />} />
          <StatCard label="Opportunities waiting for a decision" value={figures.pendingListings} href="/admin/opportunities?status=pending_review" icon={<Briefcase size={20} aria-hidden="true" />} />
          <StatCard label="Applications" value={figures.applications} href="/admin/applications" icon={<ClipboardList size={20} aria-hidden="true" />} />
        </Group>
        <Group title="The portal in numbers">
          <StatCard label="Students" value={figures.students} href="/admin/students?role=student" icon={<Users size={20} aria-hidden="true" />} />
          <StatCard label="Alumni" value={figures.alumni} href="/admin/students?role=alumni" icon={<GraduationCap size={20} aria-hidden="true" />} />
          <StatCard label="Employer accounts" value={figures.employers} href="/admin/users?role=employer" icon={<Building2 size={20} aria-hidden="true" />} />
          <StatCard label="Published opportunities" value={figures.publishedOpportunities} href="/admin/opportunities?status=approved" icon={<Briefcase size={20} aria-hidden="true" />} />
          <StatCard label="Applications" value={figures.applications} href="/admin/applications" icon={<ClipboardList size={20} aria-hidden="true" />} />
        </Group>
        {session.permissions.includes("audit.read") ? (
          <SectionCard title="Recent activity" href="/admin/audit" action="Open audit trail">
            {figures.recent.length === 0 ? (
              <p className="type-help">Nothing has happened yet.</p>
            ) : (
              <AuditList entries={figures.recent} roleLabels={roleLabels} />
            )}
          </SectionCard>
        ) : null}
      </div>
    </RoleShell>
  )
}
