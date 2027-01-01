import Link from "next/link"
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
        <p>
          Your graduate workspace is ready.{" "}
          <Link href="/alumni/profile" className="underline">
            Complete your profile
          </Link>
          {" · "}
          <Link href="/applications" className="underline">
            View applications
          </Link>
          {" · "}
          <Link href="/saved-jobs" className="underline">
            Saved jobs
          </Link>
          {" · "}
          <Link href="/recommendations" className="underline">
            Recommendations
          </Link>
          {" · "}
          <Link href="/cv" className="underline">
            CV builder
          </Link>
          {" · "}
          <Link href="/cv-clinic" className="underline">
            CV clinic
          </Link>
          {" · "}
          <Link href="/directory" className="underline">
            Alumni directory
          </Link>
          {" · "}
          <Link href="/outcomes" className="underline">
            Outcome surveys
          </Link>
          .
        </p>
      )}
    </RoleShell>
  )
}
