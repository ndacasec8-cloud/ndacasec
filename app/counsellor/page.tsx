import Link from "next/link"
import { getSchoolConfig } from "@/server/config/school"
import { RoleShell } from "@/ui/role-shell"

export default function CounsellorHomePage() {
  const school = getSchoolConfig()
  return (
    <RoleShell title={school.dashboard.counsellorTitle}>
      <ul className="list-disc pl-5">
        <li>
          <Link href="/counsellor/bookings" className="underline">
            Counselling calendar
          </Link>
        </li>
        <li>
          <Link href="/counsellor/cases" className="underline">
            Case notes and at-risk list
          </Link>
        </li>
        <li>
          <Link href="/counsellor/clinic" className="underline">
            CV clinic queue
          </Link>
        </li>
      </ul>
    </RoleShell>
  )
}
