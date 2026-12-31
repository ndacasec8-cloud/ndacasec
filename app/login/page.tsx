import { getSchoolConfig } from "@/server/config/school"
import { PublicShell } from "@/ui/public-shell"

export default function LoginPage() {
  const school = getSchoolConfig()

  return (
    <PublicShell>
      <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">
        {school.auth.loginTitle}
      </h1>
      <p className="mt-4 max-w-xl text-lg">{school.auth.loginSubtitle}</p>
      <p className="mt-6 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-5">
        Sign-in will be available when the authentication kernel is connected.
      </p>
    </PublicShell>
  )
}
