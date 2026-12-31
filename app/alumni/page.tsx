import { getPortalSession } from "@/server/auth/session"
import { getSchoolConfig } from "@/server/config/school"
import { PendingVerification } from "@/ui/pending-verification"
import { RoleShell } from "@/ui/role-shell"

export default async function AlumniHomePage() {
  const school = getSchoolConfig()
  const session = await getPortalSession()
  return (
    <RoleShell title={school.dashboard.alumniTitle}>
      {session?.account.status === "pending_verification" || session?.account.status === "rejected" ? (
        <PendingVerification />
      ) : (
        <p>Your graduate workspace is ready. Directory, mentoring, and outcomes open in later phases.</p>
      )}
    </RoleShell>
  )
}
