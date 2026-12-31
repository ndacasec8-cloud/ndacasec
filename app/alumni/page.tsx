import { getSchoolConfig } from "@/server/config/school"
import { RoleShell } from "@/ui/role-shell"

export default function AlumniHomePage() {
  const school = getSchoolConfig()
  return (
    <RoleShell title={school.dashboard.alumniTitle}>
      <p>Your graduate workspace is ready. Directory, mentoring, and outcomes open in later phases.</p>
    </RoleShell>
  )
}
