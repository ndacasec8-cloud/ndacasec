import { getSchoolConfig } from "@/server/config/school"
import { RoleShell } from "@/ui/role-shell"

export default function CounsellorHomePage() {
  const school = getSchoolConfig()
  return (
    <RoleShell title={school.dashboard.counsellorTitle}>
      <p>Your guidance workspace is ready. Calendars, case notes, and clinic review open in later phases.</p>
    </RoleShell>
  )
}
