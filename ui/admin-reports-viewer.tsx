"use client"

import { useMemo, useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select } from "@/ui/field"
import { Table } from "@/ui/table"

export type ReportData = {
  title: string
  total: number
  rows: Record<string, unknown>[]
}

export const AdminReportsViewer = ({
  titles,
  initialKey,
  initialReport,
  departments,
}: {
  titles: Record<string, string>
  initialKey: string
  initialReport: ReportData
  departments: string[]
}) => {
  const [selectedKey, setSelectedKey] = useState(initialKey)
  const [report, setReport] = useState<ReportData>(initialReport)
  const [from, setFrom] = useState("")
  const [to, setTo] = useState("")
  const [department, setDepartment] = useState("")
  const [status, setStatus] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const buildQuery = (format?: "csv" | "pdf") => {
    const params = new URLSearchParams({ key: selectedKey })
    if (format) params.set("format", format)
    if (from) params.set("from", from)
    if (to) params.set("to", to)
    if (department) params.set("department", department)
    if (status.trim()) params.set("status", status.trim())
    return params.toString()
  }

  const loadReport = async (nextKey = selectedKey) => {
    setBusy(true)
    setError("")
    const params = new URLSearchParams({ key: nextKey })
    if (from) params.set("from", from)
    if (to) params.set("to", to)
    if (department) params.set("department", department)
    if (status.trim()) params.set("status", status.trim())
    const response = await fetch(`/api/reports?${params.toString()}`)
    const body = (await response.json()) as ReportData & { error?: string }
    setBusy(false)
    if (!response.ok) {
      setError(body.error ?? "Could not load report")
      return
    }
    setReport(body)
  }

  const chartBars = useMemo(() => {
    const counts = new Map<string, number>()
    for (const row of report.rows) {
      const label = String(row.status ?? row.destination ?? row.role ?? row.category ?? "Other")
      counts.set(label, (counts.get(label) ?? 0) + 1)
    }
    const entries = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8)
    const max = Math.max(1, ...entries.map((e) => e[1]))
    return entries.map(([label, count]) => ({ label, count, pct: Math.round((count / max) * 100) }))
  }, [report.rows])

  const headers = report.rows[0] ? Object.keys(report.rows[0]) : ["No records"]

  return (
    <div className="space-y-6">
      {error ? <Alert tone="error">{error}</Alert> : null}

      <div className="grid gap-3 md:grid-cols-3">
        {Object.entries(titles).map(([key, title]) => (
          <div
            key={key}
            className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
              selectedKey === key ? "border-[var(--color-primary)] bg-emerald-50/40" : "border-gray-200 bg-white"
            }`}
          >
            <button
              type="button"
              className="text-left text-sm font-medium text-gray-900 hover:underline"
              onClick={() => {
                setSelectedKey(key)
                void loadReport(key)
              }}
            >
              {title}
            </button>
            <div className="flex gap-2 text-xs font-semibold text-[var(--color-primary)]">
              <a href={`/api/reports?key=${key}&format=csv`}>CSV</a>
              <a href={`/api/reports?key=${key}&format=pdf`}>PDF</a>
            </div>
          </div>
        ))}
      </div>

      <section className="grid gap-3 rounded-xl border border-gray-200 bg-white p-4 md:grid-cols-[1fr_1fr_1fr_1fr_auto] md:items-end">
        <Field id="rpt-from" label="From date">
          <Input id="rpt-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </Field>
        <Field id="rpt-to" label="To date">
          <Input id="rpt-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </Field>
        <Field id="rpt-dept" label="Department">
          <Select id="rpt-dept" value={department} onChange={(e) => setDepartment(e.target.value)}>
            <option value="">All departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="rpt-status" label="Status">
          <Input id="rpt-status" placeholder="e.g. active, approved" value={status} onChange={(e) => setStatus(e.target.value)} />
        </Field>
        <Button type="button" onClick={() => void loadReport()} disabled={busy}>
          {busy ? "Loading..." : "Apply filters"}
        </Button>
      </section>

      <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{report.title}</h2>
            <p className="text-sm text-gray-500">Total matching records: {report.total}</p>
          </div>
          <div className="flex gap-3 text-sm font-semibold text-[var(--color-primary)]">
            <a href={`/api/reports?${buildQuery("csv")}`} className="underline">Export filtered CSV</a>
            <a href={`/api/reports?${buildQuery("pdf")}`} className="underline">Export filtered PDF</a>
          </div>
        </div>

        {chartBars.length > 0 ? (
          <div className="space-y-2 rounded-lg bg-gray-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Breakdown chart</p>
            {chartBars.map((bar) => (
              <div key={bar.label} className="grid grid-cols-[140px_1fr_48px] items-center gap-3 text-xs">
                <span className="truncate font-medium text-gray-700">{bar.label.replaceAll("_", " ")}</span>
                <div className="h-3 overflow-hidden rounded-full bg-gray-200">
                  <div className="h-full rounded-full bg-[var(--color-primary)]" style={{ width: `${bar.pct}%` }} />
                </div>
                <span className="text-right font-semibold text-gray-800">{bar.count}</span>
              </div>
            ))}
          </div>
        ) : null}

        <Table headers={headers}>
          {report.rows.length === 0 ? (
            <tr>
              <td colSpan={headers.length} className="px-3 py-6 text-center text-sm text-gray-500">
                No rows match the selected filters.
              </td>
            </tr>
          ) : (
            report.rows.slice(0, 50).map((row, idx) => (
              <tr key={idx} className="border-t border-[var(--color-border)]">
                {headers.map((header) => (
                  <td key={header} className="px-3 py-2 text-sm text-gray-800">
                    {String(row[header] ?? "—")}
                  </td>
                ))}
              </tr>
            ))
          )}
        </Table>
      </section>
    </div>
  )
}
