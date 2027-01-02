import Link from "next/link"
import { LogIn } from "lucide-react"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { AuthShell } from "@/ui/auth-shell"
import { LoginForm } from "@/ui/login-form"

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const school = await getLiveSchoolConfig()
  const next = (await searchParams).next ?? ""

  return (
    <AuthShell
      title={school.auth.loginTitle}
      subtitle={school.auth.loginSubtitle}
      icon={<LogIn className="h-8 w-8" aria-hidden="true" />}
    >
      <LoginForm nextPath={next} />
      <p className="mt-8 text-center text-[var(--color-muted-foreground)]">
        Don&apos;t have an account?{" "}
        <Link href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"} className="font-bold text-[var(--color-link)]">
          Join {school.shortName}
        </Link>
      </p>
    </AuthShell>
  )
}
