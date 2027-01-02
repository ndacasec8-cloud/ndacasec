import { checklistLabel, type ProfileCopy } from "@/ui/profile-fields"

export const ProfileProgress = ({
  completeness,
  checklist,
  copy,
}: {
  completeness: number
  checklist: { key: string; done: boolean }[]
  copy: ProfileCopy
}) => (
  <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 shadow-sm">
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-base font-semibold text-[var(--color-heading)]">{copy.progressLabel}</h2>
      <p className="text-base font-semibold text-[var(--color-heading)]">{completeness}%</p>
    </div>
    <div
      className="h-2 overflow-hidden rounded-full bg-gray-100"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={completeness}
      aria-label={copy.progressLabel}
    >
      <div
        className="h-full rounded-full bg-[var(--color-primary)]"
        style={{ width: `${completeness}%` }}
      />
    </div>
    <ul className="mt-4 grid gap-2 md:grid-cols-2">
      {checklist.map((item) => (
        <li key={item.key} className="flex min-h-11 items-center gap-3 text-sm text-[var(--color-foreground)]">
          <span
            className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
              item.done
                ? "bg-[var(--color-primary)] text-white"
                : "border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-muted-foreground)]"
            }`}
            aria-hidden="true"
          >
            {item.done ? "✓" : ""}
          </span>
          <span>{checklistLabel(item.key, copy.labels)}</span>
          <span className="sr-only">{item.done ? copy.complete : copy.incomplete}</span>
        </li>
      ))}
    </ul>
  </section>
)
