import type { ReactNode } from "react"

export const EmptyState = ({
  icon,
  title,
  children,
  action,
}: {
  icon: ReactNode
  title: string
  children?: ReactNode
  action?: ReactNode
}) => (
  <div className="flex flex-col items-center gap-2 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-8 text-center">
    <span className="text-[var(--color-primary)]">{icon}</span>
    <p className="font-semibold text-[var(--color-heading)]">{title}</p>
    {children ? <div className="type-help max-w-md">{children}</div> : null}
    {action}
  </div>
)
