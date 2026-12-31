import Link from "next/link"
import { getSchoolConfig } from "@/server/config/school"
import { getSetting } from "@/server/services/settings"
import { PublicShell } from "@/ui/public-shell"
import { RegisterForm } from "@/ui/register-form"

export default async function RegisterPage() {
  const school = getSchoolConfig()
  let employerSignup = school.publicEmployerSignup
  try {
    employerSignup = employerSignup && Boolean(await getSetting("publicEmployerSelfRegistration"))
  } catch {
    employerSignup = school.publicEmployerSignup
  }

  return (
    <PublicShell>
      <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">
        {school.auth.registerTitle}
      </h1>
      <p className="mt-4 max-w-xl text-lg">{school.auth.registerSubtitle}</p>
      <p className="mt-3 max-w-xl">
        Read the <Link href="/privacy" className="underline">privacy notice</Link> before you
        register. Staff accounts are invited by an administrator.
      </p>
      <RegisterForm
        departments={school.departments}
        levels={school.levels}
        employerSignup={employerSignup}
      />
    </PublicShell>
  )
}
