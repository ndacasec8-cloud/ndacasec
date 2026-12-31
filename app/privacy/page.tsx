import { getSchoolConfig } from "@/server/config/school"
import { PublicShell } from "@/ui/public-shell"

export default function PrivacyPage() {
  const school = getSchoolConfig()

  return (
    <PublicShell>
      <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold">
        {school.legal.privacyLabel}
      </h1>
      <p className="mt-4 max-w-3xl text-lg">
        This portal collects only the information needed for career services. The full notice
        will be published before production launch.
      </p>
    </PublicShell>
  )
}
