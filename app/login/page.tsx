import Link from "next/link"
import { LogIn } from "lucide-react"
import { getSchoolConfig } from "@/server/config/school"
import { AuthShell } from "@/ui/auth-shell"
import { LoginForm } from "@/ui/login-form"

export default function LoginPage() {
  const school = getSchoolConfig()

  return (
    <AuthShell
      title={school.auth.loginTitle}
      subtitle={school.auth.loginSubtitle}
      icon={<LogIn className="h-8 w-8" aria-hidden="true" />}
    >
      <LoginForm />
      <p className="mt-6 text-center text-gray-600">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="font-bold text-[var(--color-primary)]">
          Join {school.shortName}
        </Link>
      </p>
      <p className="mt-4 text-center text-sm">
        <Link href="/forgot-password" className="font-semibold text-[var(--color-primary)]">
          Forgot password?
        </Link>
        {" · "}
        <Link href="/verify-email" className="underline">
          Resend verification
        </Link>
      </p>
    </AuthShell>
  )
}
