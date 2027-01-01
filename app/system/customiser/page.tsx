import { requirePagePermission } from "@/server/auth/page-guards"
import { getOverlayPayload } from "@/server/services/overlay"
import { getSchoolConfig } from "@/server/config/school"
import { getLiveTheme } from "@/server/services/overlay"
import { CustomiserForm } from "@/ui/customiser-form"
import { RoleShell } from "@/ui/role-shell"

export default async function CustomiserPage() {
  await requirePagePermission("settings.write")
  const overlay = await getOverlayPayload()
  const school = getSchoolConfig()
  const theme = await getLiveTheme()
  return (
    <RoleShell title="School customiser">
      <p>Brand, modules, and copy can be changed without a code change.</p>
      <CustomiserForm
        initial={{
          shortName: overlay.shortName ?? school.shortName,
          centreName: overlay.centreName ?? school.centreName,
          primaryColor: overlay.primaryColor ?? theme.colors.primary,
        }}
      />
    </RoleShell>
  )
}
