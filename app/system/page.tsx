import { LayoutDashboard, Palette, ScrollText, Settings, ShieldCheck, Users } from "lucide-react"
import { PageIntro } from "@/ui/page-intro"
import { RoleShell } from "@/ui/role-shell"
import { StatCard } from "@/ui/stat-card"

export default function SystemHomePage() {
  return (
    <RoleShell title="Overview">
      <PageIntro>Look after who can use the portal and how it works. Select a card to open it.</PageIntro>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Queues, students, employers and the rest of career services" value="Dashboard" href="/admin" icon={<LayoutDashboard size={20} aria-hidden="true" />} />
        <StatCard label="Find people, stop or restore access, invite staff" value="Users" href="/admin/users" icon={<Users size={20} aria-hidden="true" />} />
        <StatCard label="Turn features on or off" value="Settings" href="/system/settings" icon={<Settings size={20} aria-hidden="true" />} />
        <StatCard label="Choose what each role can do" value="Roles" href="/system/roles" icon={<ShieldCheck size={20} aria-hidden="true" />} />
        <StatCard label="Logo, pictures, colours and wording" value="Customiser" href="/system/customiser" icon={<Palette size={20} aria-hidden="true" />} />
        <StatCard label="See who did what, and when" value="Audit trail" href="/admin/audit" icon={<ScrollText size={20} aria-hidden="true" />} />
      </div>
    </RoleShell>
  )
}
