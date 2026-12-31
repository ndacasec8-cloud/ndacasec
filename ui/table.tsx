import type { ReactNode } from "react"

export const Table = ({
  headers,
  children,
}: {
  headers: string[]
  children: ReactNode
}) => (
  <div className="overflow-x-auto rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)]">
    <table className="min-w-full text-left text-base">
      <thead className="bg-[var(--color-muted)]">
        <tr>
          {headers.map((header) => (
            <th key={header} className="px-3 py-3 font-semibold">
              {header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  </div>
)
