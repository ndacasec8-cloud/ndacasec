import Link from "next/link"
import { PublicShell } from "@/ui/public-shell"
import { getSchoolConfig } from "@/server/config/school"

export default function AlumniConnectPage() {
  const school = getSchoolConfig()
  return (
    <PublicShell banner={{ title: "Alumni Connect", crumb: "Alumni Connect" }}>
      <h2 className="text-4xl font-black">Stay connected with {school.centreName}</h2>
      <p className="mt-4 max-w-3xl text-lg text-[var(--color-muted-foreground)]">
        Alumni can update a graduate profile, join the directory, report outcomes, and offer mentoring.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/login" className="inline-flex min-h-11 items-center rounded-lg bg-[var(--color-primary)] px-6 font-bold text-white">
          Login
        </Link>
        <Link href="/register" className="inline-flex min-h-11 items-center rounded-lg border border-[var(--color-primary)] px-6 font-bold text-[var(--color-primary)]">
          Join {school.shortName}
        </Link>
      </div>
    </PublicShell>
  )
}
