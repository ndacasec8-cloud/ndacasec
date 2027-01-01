import type { ReactNode } from "react"

export const Table = ({
  headers,
  children,
}: {
  headers: string[]
  children: ReactNode
}) => (
  <div className="overflow-hidden rounded border border-gray-200 bg-white">
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200 bg-gray-50">
            {headers.map((header) => (
              <th key={header} className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  </div>
)
