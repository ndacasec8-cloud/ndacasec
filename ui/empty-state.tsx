import type { ReactNode } from "react"

export const EmptyState = ({
  icon,
  title,
  children,
}: {
  icon: ReactNode
  title: string
  children?: ReactNode
}) => (
  <div className="flex flex-col items-center gap-2 rounded border border-gray-200 bg-white px-4 py-10 text-center">
    <span className="text-gray-500">{icon}</span>
    <p className="font-semibold text-gray-900">{title}</p>
    {children ? <div className="max-w-md text-sm text-gray-700">{children}</div> : null}
  </div>
)
