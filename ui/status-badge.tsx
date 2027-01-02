import { statusLabel } from "@/ui/labels"

const tones: Record<string, string> = {
  active: "border-emerald-200 bg-emerald-50 text-emerald-800",
  approved: "border-emerald-200 bg-emerald-50 text-emerald-800",
  selected: "border-emerald-200 bg-emerald-50 text-emerald-800",
  completed: "border-emerald-200 bg-emerald-50 text-emerald-800",
  verified: "border-emerald-200 bg-emerald-50 text-emerald-800",
  visible: "border-emerald-200 bg-emerald-50 text-emerald-800",
  pending: "border-amber-200 bg-amber-50 text-amber-900",
  pending_review: "border-amber-200 bg-amber-50 text-amber-900",
  pending_verification: "border-amber-200 bg-amber-50 text-amber-900",
  submitted: "border-amber-200 bg-amber-50 text-amber-900",
  claimed: "border-sky-200 bg-sky-50 text-sky-800",
  needs_revision: "border-amber-200 bg-amber-50 text-amber-900",
  accepted: "border-emerald-200 bg-emerald-50 text-emerald-800",
  answered: "border-emerald-200 bg-emerald-50 text-emerald-800",
  paused: "border-amber-200 bg-amber-50 text-amber-900",
  open: "border-amber-200 bg-amber-50 text-amber-900",
  under_review: "border-sky-200 bg-sky-50 text-sky-800",
  shortlisted: "border-sky-200 bg-sky-50 text-sky-800",
  rescheduled: "border-sky-200 bg-sky-50 text-sky-800",
  rejected: "border-red-200 bg-red-50 text-red-800",
  suspended: "border-red-200 bg-red-50 text-red-800",
  hidden: "border-red-200 bg-red-50 text-red-800",
  closed: "border-[var(--color-border)] bg-[var(--color-muted)] text-[var(--color-foreground)]",
  unverified: "border-[var(--color-border)] bg-[var(--color-muted)] text-[var(--color-foreground)]",
}

export const StatusBadge = ({ status, label }: { status: string; label?: string }) => {
  const key = status.toLowerCase().replaceAll(" ", "_")
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[0.6875rem] font-semibold ${tones[key] ?? "border-[var(--color-border)] bg-[var(--color-muted)] text-[var(--color-foreground)]"}`}>
      {label ?? statusLabel(key)}
    </span>
  )
}
