import type { ReactNode } from "react"
import { cn } from "@/ui/cn"

export const Table = ({
  headers,
  children,
}: {
  headers: (string | { label: string; className: string })[]
  children: ReactNode
}) => (
  <div className="overflow-hidden rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)]">
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable table">
      <table className="ui-table w-full text-sm">
        <thead>
          <tr>
            {headers.map((header) => {
              const label = typeof header === "string" ? header : header.label
              return (
                <th
                  key={label}
                  className={cn(
                    "whitespace-nowrap px-3 py-2.5 text-left text-[0.6875rem] font-semibold uppercase tracking-wide text-[var(--color-foreground)]",
                    typeof header === "string" ? undefined : header.className,
                  )}
                >
                  {label}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  </div>
)
