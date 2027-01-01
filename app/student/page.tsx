import Link from "next/link"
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
        <p>
          Your career workspace is ready.{" "}
          <Link href="/student/profile" className="underline">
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
          <Link href="/counselling" className="underline">
            Counselling
          </Link>
          {" · "}
          <Link href="/siwes" className="underline">
            Industrial training
          </Link>
          {" · "}
          <Link href="/directory" className="underline">
            Alumni directory
          </Link>
          {" · "}
          <Link href="/cv" className="underline">
            CV builder
          </Link>
          {" · "}
          <Link href="/cv-clinic" className="underline">
            CV clinic
          </Link>
          .
        </p>
      )}
    </RoleShell>
  )
}
