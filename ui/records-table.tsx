"use client"

import { useMemo, useState, type ReactNode } from "react"
import { Button } from "@/ui/button"
import { RowActions, type RowAction } from "@/ui/row-actions"
import { cn } from "@/ui/cn"

export type RecordsTableRow = {
  id: string
  cells: ReactNode[]
  exportValues?: string[]
  actions: RowAction[]
}

export const RecordsTable = ({
  headers,
  rows,
  exportFilename = "selected-records.csv",
  exportHeaders,
}: {
  headers: (string | { label: string; className?: string })[]
  rows: RecordsTableRow[]
  exportFilename?: string
  exportHeaders?: string[]
}) => {
  const [selected, setSelected] = useState<string[]>([])
  const ids = useMemo(() => rows.map((row) => row.id), [rows])
  const allSelected = ids.length > 0 && ids.every((id) => selected.includes(id))

  const toggleAll = () => {
    setSelected(allSelected ? [] : ids)
  }

  const toggle = (id: string) => {
    setSelected((current) => (current.includes(id) ? current.filter((row) => row !== id) : [...current, id]))
  }

  const exportSelected = () => {
    const chosen = rows.filter((row) => selected.includes(row.id))
    const headersLine = (exportHeaders ?? headers.map((header) => (typeof header === "string" ? header : header.label))).join(",")
    const body = chosen
      .map((row) =>
        (row.exportValues ?? []).map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","),
      )
      .join("\n")
    const blob = new Blob([[headersLine, body].filter(Boolean).join("\n")], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = exportFilename
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-3">
      {selected.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2">
          <p className="type-help">{selected.length} selected</p>
          <Button type="button" variant="secondary" onClick={exportSelected}>
            Export selected
          </Button>
          <Button type="button" variant="ghost" onClick={() => setSelected([])}>
            Clear selection
          </Button>
        </div>
      ) : null}
      <div className="overflow-hidden rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)]">
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable table">
          <table className="ui-table w-full text-sm">
            <thead>
              <tr>
                <th className="w-10 px-3 py-2.5">
                  <input
                    type="checkbox"
                    className="h-4 w-4"
                    checked={allSelected}
                    onChange={toggleAll}
                    aria-label="Select all rows"
                  />
                </th>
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
                <th className="px-3 py-2.5 text-left text-[0.6875rem] font-semibold uppercase tracking-wide text-[var(--color-foreground)]">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="px-3 py-2">
                    <input
                      type="checkbox"
                      className="h-4 w-4"
                      checked={selected.includes(row.id)}
                      onChange={() => toggle(row.id)}
                      aria-label={`Select ${row.id}`}
                    />
                  </td>
                  {row.cells.map((cell, index) => (
                    <td key={`${row.id}-${index}`} className="px-3 py-2 align-middle">
                      {cell}
                    </td>
                  ))}
                  <td className="px-3 py-2 align-middle">
                    <RowActions items={row.actions} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
