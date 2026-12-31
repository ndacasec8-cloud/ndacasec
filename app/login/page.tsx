import Link from "next/link"
import { getSchoolConfig } from "@/server/config/school"
import { LoginForm } from "@/ui/login-form"
import { PublicShell } from "@/ui/public-shell"

export default function LoginPage() {
  const school = getSchoolConfig()

  return (
    <PublicShell>
      <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">
        {school.auth.loginTitle}
      </h1>
      <p className="mt-4 max-w-xl text-lg">{school.auth.loginSubtitle}</p>
      <LoginForm />
      <p className="mt-6">
        <Link href="/forgot-password" className="underline">
          Forgot password
        </Link>
        {" · "}
        <Link href="/verify-email" className="underline">
          Resend verification
        </Link>
      </p>
    </PublicShell>
  )
}
