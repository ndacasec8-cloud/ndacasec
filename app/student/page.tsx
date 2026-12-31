import { getSchoolConfig } from "@/server/config/school"
import { RoleShell } from "@/ui/role-shell"

export default function StudentHomePage() {
  const school = getSchoolConfig()
  return (
    <RoleShell title={school.dashboard.studentTitle}>
      <p>Your career workspace is ready. Profile, applications, and counselling open in later phases.</p>
    </RoleShell>
  )
}
