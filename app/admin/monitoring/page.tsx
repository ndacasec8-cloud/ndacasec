import { Activity, Database, Mail } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import { getMonitoringSnapshot } from "@/server/services/monitoring"
import { PageIntro } from "@/ui/page-intro"
import { RoleShell } from "@/ui/role-shell"
import { StatCard } from "@/ui/stat-card"

export default async function AdminMonitoringPage() {
  const session = await requirePagePermission("reports.read")
  const snapshot = await getMonitoringSnapshot(session.account)
  return (
    <RoleShell title="System monitoring">
      <PageIntro>
        Database reachability, email queue counts, and the latest backup. Checked{" "}
        {snapshot.checkedAt.toISOString().slice(0, 16).replace("T", " ")} UTC.
      </PageIntro>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Database" value={snapshot.database === "up" ? "Reachable" : "Unavailable"} icon={<Database size={20} aria-hidden="true" />} />
        <StatCard label="Emails waiting" value={String(snapshot.emailJobs.pending)} icon={<Mail size={20} aria-hidden="true" />} />
        <StatCard label="Emails failed" value={String(snapshot.emailJobs.failed)} icon={<Mail size={20} aria-hidden="true" />} />
        <StatCard label="Emails sent" value={String(snapshot.emailJobs.completed)} icon={<Mail size={20} aria-hidden="true" />} />
        <StatCard
          label="Last queue activity"
          value={snapshot.lastJobAt ? snapshot.lastJobAt.toISOString().slice(0, 16).replace("T", " ") : "None yet"}
          icon={<Activity size={20} aria-hidden="true" />}
        />
        <StatCard
          label={
            snapshot.lastBackup
              ? `Last backup · ${snapshot.lastBackup.startedAt.toISOString().slice(0, 16).replace("T", " ")} UTC`
              : "Last backup"
          }
          value={
            snapshot.lastBackup
              ? snapshot.lastBackup.status.slice(0, 1).toUpperCase() + snapshot.lastBackup.status.slice(1)
              : "None yet"
          }
          icon={<Database size={20} aria-hidden="true" />}
        />
      </div>
    </RoleShell>
  )
}
