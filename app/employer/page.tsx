import { getSchoolConfig } from "@/server/config/school"
import { RoleShell } from "@/ui/role-shell"

export default function EmployerHomePage() {
  const school = getSchoolConfig()
  return (
    <RoleShell title={school.dashboard.employerTitle}>
      <p>Your organisation workspace is ready. Listings and recruitment open in later phases.</p>
    </RoleShell>
  )
}
