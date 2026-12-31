import { getSchoolConfig } from "@/server/config/school"
import { PublicShell } from "@/ui/public-shell"

export default function RegisterPage() {
  const school = getSchoolConfig()

  return (
    <PublicShell>
      <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">
        {school.auth.registerTitle}
      </h1>
      <p className="mt-4 max-w-xl text-lg">{school.auth.registerSubtitle}</p>
      <p className="mt-6 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-5">
        Registration will be available when the authentication kernel is connected.
      </p>
    </PublicShell>
  )
}
