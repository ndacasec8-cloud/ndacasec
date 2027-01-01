import Link from "next/link"
import { getSchoolConfig } from "@/server/config/school"
import { RoleShell } from "@/ui/role-shell"

export default function EmployerHomePage() {
  const school = getSchoolConfig()
  return (
    <RoleShell title={school.dashboard.employerTitle}>
      <ul className="list-disc pl-5">
        <li>
          <Link href="/employer/organisation" className="underline">
            Organisation profile and CAC pack
          </Link>
        </li>
        <li>
          <Link href="/employer/opportunities" className="underline">
            Opportunities
          </Link>
        </li>
        <li>
          <Link href="/employer/siwes" className="underline">
            Placement evaluations
          </Link>
        </li>
      </ul>
    </RoleShell>
  )
}
