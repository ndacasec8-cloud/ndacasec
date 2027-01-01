import Link from "next/link"
import { ChevronDown } from "lucide-react"
import type { SchoolConfig } from "@/school/school.config"
import type { AuditActor, AuditEntry } from "@/server/services/audit"
import { formatDateTime } from "@/ui/format"
import { roleLabel } from "@/ui/labels"

const MISSING_ACTOR = {
  system: { name: "System", detail: "Done by the portal itself" },
  no_account: { name: "Unknown person", detail: "No account uses that email" },
  not_recorded: { name: "Not recorded", detail: "This older record did not save who did it" },
}

const Actor = ({ actor, roleLabels }: { actor: AuditActor; roleLabels: SchoolConfig["roleLabels"] }) => {
  const missing = actor.kind === "person" ? null : MISSING_ACTOR[actor.kind]
  return (
    <div className="min-w-0">
      <p className="break-words text-sm font-semibold text-gray-900">{actor.kind === "person" ? actor.name : missing?.name}</p>
      <p className="break-words text-sm text-gray-600">
        {actor.kind === "person" ? `${actor.email}, ${roleLabel(actor.role, roleLabels)}` : missing?.detail}
      </p>
    </div>
  )
}

const Details = ({ entry }: { entry: AuditEntry }) => {
  if (entry.changes.length === 0 && !entry.note) return null
  return (
    <details className="group mt-1">
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1 text-sm font-medium text-[var(--color-primary)] hover:underline [&::-webkit-details-marker]:hidden">
        See what changed
        <ChevronDown size={18} className="transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
      </summary>
      {entry.changes.length > 0 ? (
        <dl className="space-y-3 rounded border border-gray-200 bg-gray-50 p-3">
          {entry.changes.map((change) => (
            <div key={change.label}>
              <dt className="text-sm font-medium text-gray-900">{change.label}</dt>
              <dd className="mt-0.5 grid gap-1 text-sm text-gray-800 sm:grid-cols-2 sm:gap-4">
                <span className="break-words">
                  <span className="text-gray-600">Before: </span>
                  {change.before ?? "Nothing recorded"}
                </span>
                <span className="break-words">
                  <span className="text-gray-600">After: </span>
                  {change.after ?? "Nothing recorded"}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      {entry.note ? <p className="mt-2 text-sm text-gray-700">{entry.note}</p> : null}
    </details>
  )
}

export const AuditList = ({
  entries,
  roleLabels,
  compact = false,
}: {
  entries: AuditEntry[]
  roleLabels: SchoolConfig["roleLabels"]
  compact?: boolean
}) => (
  <ul className="divide-y divide-gray-200">
    {entries.map((entry) => (
      <li
        key={entry.id}
        className={compact ? "space-y-1 py-3" : "grid gap-2 px-4 py-4 md:grid-cols-[10rem_minmax(0,1fr)_minmax(0,1.4fr)] md:gap-4"}
      >
        <time dateTime={entry.occurredAt.toISOString()} className="block text-sm text-gray-600">
          {formatDateTime(entry.occurredAt)}
        </time>
        <Actor actor={entry.actor} roleLabels={roleLabels} />
        <div className="min-w-0">
          <p className="text-sm text-gray-900">{entry.actionLabel}</p>
          {entry.record?.name ? (
            <p className="break-words text-sm text-gray-700">
              {entry.record.type}:{" "}
              {entry.record.href ? (
                <Link href={entry.record.href} className="inline-block py-1 font-medium text-[var(--color-primary)] underline">
                  {entry.record.name}
                </Link>
              ) : (
                entry.record.name
              )}
            </p>
          ) : null}
          {compact ? null : <Details entry={entry} />}
        </div>
      </li>
    ))}
  </ul>
)
