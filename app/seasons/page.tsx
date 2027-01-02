import Link from "next/link"
import { notFound } from "next/navigation"
import { requirePageRole } from "@/server/auth/page-guards"
import { listOpenSeasons } from "@/server/services/seasons"
import { EmptyState } from "@/ui/empty-state"
import { formatDateTime } from "@/ui/format"
import { RoleShell } from "@/ui/role-shell"
import { Briefcase } from "lucide-react"

export default async function OpenSeasonsPage() {
  const session = await requirePageRole(["student", "alumni"])
  let seasons: Awaited<ReturnType<typeof listOpenSeasons>>
  try {
    seasons = await listOpenSeasons(session.account)
  } catch {
    notFound()
  }
  return (
    <RoleShell title="Trainee seasons">
      {seasons.length === 0 ? (
        <EmptyState icon={<Briefcase size={28} aria-hidden="true" />} title="No open trainee seasons">
          Seasons appear here when you are eligible and the centre has opened one.
        </EmptyState>
      ) : (
        <ul className="space-y-4">
          {seasons.map((season) => (
            <li key={season.id} className="rounded-xl border border-gray-200 bg-white p-4">
              <Link href={`/seasons/${season.id}`} className="font-semibold text-[var(--color-primary)] underline">
                {season.name}
              </Link>
              <p className="mt-1 text-sm text-gray-700">
                Open until {formatDateTime(season.endsAt)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </RoleShell>
  )
}
