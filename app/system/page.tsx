import { ScrollText, Settings, ShieldCheck } from "lucide-react"
import { RoleShell } from "@/ui/role-shell"
import { StatCard } from "@/ui/stat-card"

export default function SystemHomePage() {
  return (
    <RoleShell title="Overview">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Portal settings" value="Open" icon={<Settings size={20} aria-hidden="true" />} />
        <StatCard label="Roles" value="Manage" icon={<ShieldCheck size={20} aria-hidden="true" />} />
        <StatCard label="Audit trail" value="Review" icon={<ScrollText size={20} aria-hidden="true" />} />
      </div>
    </RoleShell>
  )
}
