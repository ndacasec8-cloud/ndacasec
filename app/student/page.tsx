import { getPortalSession } from "@/server/auth/session"
import { getSchoolConfig } from "@/server/config/school"
import { PendingVerification } from "@/ui/pending-verification"
import { RoleShell } from "@/ui/role-shell"

export default async function StudentHomePage() {
  const school = getSchoolConfig()
  const session = await getPortalSession()
  return (
    <RoleShell title={school.dashboard.studentTitle}>
      {session?.account.status === "pending_verification" || session?.account.status === "rejected" ? (
        <PendingVerification />
      ) : (
        <p>Your career workspace is ready. Profile, applications, and counselling open in later phases.</p>
      )}
    </RoleShell>
  )
}
