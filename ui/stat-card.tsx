import type { ReactNode } from "react"

export const StatCard = ({
  label,
  value,
  icon,
}: {
  label: string
  value: number | string
  icon: ReactNode
}) => (
  <div className="flex items-start gap-4 rounded border border-gray-200 bg-white p-4">
    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded bg-[var(--color-navy)]/10 text-[var(--color-navy)]">
      {icon}
    </div>
    <div className="min-w-0">
      <p className="text-2xl font-bold leading-none text-gray-900">{value}</p>
      <p className="mt-1 text-sm leading-tight text-gray-600">{label}</p>
    </div>
  </div>
)
