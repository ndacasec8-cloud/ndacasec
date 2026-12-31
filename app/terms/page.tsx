import { getSchoolConfig } from "@/server/config/school"
import { PublicShell } from "@/ui/public-shell"

export default function TermsPage() {
  const school = getSchoolConfig()

  return (
    <PublicShell>
      <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">
        {school.legal.termsLabel}
      </h1>
      <p className="mt-4 max-w-3xl text-lg">
        Use of this portal is limited to career-centre services for students, alumni, employers,
        and authorised staff.
      </p>
    </PublicShell>
  )
}
