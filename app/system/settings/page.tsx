import { getAllSettings } from "@/server/services/settings"
import { RoleShell } from "@/ui/role-shell"
import { SettingsForm } from "@/ui/settings-form"

export default async function SystemSettingsPage() {
  const settings = await getAllSettings()
  return (
    <RoleShell
      title="Portal settings"
      description="Portal rules that affect sign-up, verification, and career services."
    >
      <SettingsForm settings={settings} />
    </RoleShell>
  )
}
