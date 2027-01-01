import Link from "next/link"
import { UserPlus } from "lucide-react"
import { getSchoolConfig } from "@/server/config/school"
import { getSetting } from "@/server/services/settings"
import { AuthShell } from "@/ui/auth-shell"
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
    <AuthShell
      title={school.auth.registerTitle}
      subtitle={school.auth.registerSubtitle}
      icon={<UserPlus className="h-8 w-8" aria-hidden="true" />}
    >
      <p className="mb-4 text-sm text-gray-600">
        Read the <Link href="/privacy" className="underline">privacy notice</Link> before you
        register. Staff accounts are invited by an administrator.
      </p>
      <RegisterForm
        departments={school.departments}
        levels={school.levels}
        employerSignup={employerSignup}
      />
    </AuthShell>
  )
}
