"use client"

import { useMemo, useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Input, Select } from "@/ui/field"
import { sentenceCase, statusLabel } from "@/ui/labels"
import { Table } from "@/ui/table"

export type ReportData = {
  title: string
  total: number
  rows: Record<string, unknown>[]
  summary?: { department: string; year: string; total: number }[]
}

const chartLabel = (value: string) => {
  const labelled = statusLabel(value)
  return labelled === sentenceCase(value) || labelled !== value ? labelled : sentenceCase(value)
}

export const AdminReportsViewer = ({
  titles,
  initialKey,
  initialReport,
  departments,
  categories,
}: {
  titles: Record<string, string>
  initialKey: string
  initialReport: ReportData
  departments: string[]
  categories: { slug: string; name: string }[]
}) => {
  const [selectedKey, setSelectedKey] = useState(initialKey)
  const [report, setReport] = useState<ReportData>(initialReport)
  const [from, setFrom] = useState("")
  const [to, setTo] = useState("")
  const [department, setDepartment] = useState("")
  const [category, setCategory] = useState("")
  const [status, setStatus] = useState("")
  const [year, setYear] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const query = (key: string, format?: "csv" | "pdf") => {
    const params = new URLSearchParams({ key })
    if (format) params.set("format", format)
    if (from) params.set("from", from)
    if (to) params.set("to", to)
    if (department) params.set("department", department)
    if (category) params.set("category", category)
    if (status.trim()) params.set("status", status.trim())
    if (year.trim()) params.set("year", year.trim())
    return params.toString()
  }

  const loadReport = async (nextKey = selectedKey) => {
    setBusy(true)
    setError("")
    const response = await fetch(`/api/reports?${query(nextKey)}`)
    const body = (await response.json()) as ReportData & { error?: string }
    setBusy(false)
    if (!response.ok) {
      setError(body.error ?? "The report could not be loaded")
      return
    }
    setSelectedKey(nextKey)
    setReport(body)
  }

  const chartBars = useMemo(() => {
    const counts = new Map<string, number>()
    for (const row of report.rows) {
      const raw = String(row.status ?? row.destination ?? row.role ?? row.category ?? "Other")
      const label = chartLabel(raw)
      counts.set(label, (counts.get(label) ?? 0) + 1)
    }
    const entries = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8)
    const max = Math.max(1, ...entries.map((entry) => entry[1]))
    return entries.map(([label, count]) => ({ label, count, pct: Math.round((count / max) * 100) }))
  }, [report.rows])

  const headers = report.rows[0] ? Object.keys(report.rows[0]) : ["No records"]

  return (
    <div className="space-y-6">
      {error ? <Alert tone="error">{error}</Alert> : null}

      <div className="grid gap-3 md:grid-cols-3">
        {Object.entries(titles).map(([key, title]) => (
          <button
            key={key}
            type="button"
            className={`min-h-11 rounded-xl border px-4 py-3 text-left text-sm font-medium text-[var(--color-heading)] ${
              selectedKey === key ? "border-[var(--color-primary)] bg-[var(--color-card)]" : "border-[var(--color-border)] bg-[var(--color-card)]"
            }`}
            onClick={() => void loadReport(key)}
          >
            {title}
          </button>
        ))}
      </div>

      <section className="grid gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 md:grid-cols-3 md:items-end">
        <Field id="rpt-from" label="From date">
          <Input id="rpt-from" type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
        </Field>
        <Field id="rpt-to" label="To date">
          <Input id="rpt-to" type="date" value={to} onChange={(event) => setTo(event.target.value)} />
        </Field>
        <Field id="rpt-dept" label="Department">
          <Select id="rpt-dept" value={department} onChange={(event) => setDepartment(event.target.value)}>
            <option value="">All departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </Select>
        </Field>
        <Field id="rpt-category" label="Opportunity type">
          <Select id="rpt-category" value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">All types</option>
            {categories.map((item) => (
              <option key={item.slug} value={item.slug}>{item.name}</option>
            ))}
          </Select>
        </Field>
        <Field id="rpt-status" label="Status" hint="Use the saved status, for example approved.">
          <Input id="rpt-status" value={status} onChange={(event) => setStatus(event.target.value)} />
        </Field>
        <Field id="rpt-year" label="Graduation year" hint="Used by the graduate outcomes report.">
          <Input id="rpt-year" value={year} onChange={(event) => setYear(event.target.value)} inputMode="numeric" />
        </Field>
        <Button type="button" onClick={() => void loadReport()} disabled={busy}>
          {busy ? "Loading…" : "Apply filters"}
        </Button>
      </section>

      <section className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--color-heading)]">{report.title}</h2>
            <p className="type-help">{report.total} matching {report.total === 1 ? "record" : "records"}</p>
          </div>
          <div className="flex gap-3 text-sm font-semibold text-[var(--color-primary)]">
            <a href={`/api/reports?${query(selectedKey, "csv")}`} className="underline">Download CSV</a>
            <a href={`/api/reports?${query(selectedKey, "pdf")}`} className="underline">Download PDF</a>
          </div>
        </div>

        {report.summary && report.summary.length > 0 ? (
          <Table headers={["Department", "Graduation year", "Outcomes"]}>
            {report.summary.map((row) => (
              <tr key={`${row.department}-${row.year}`} className="border-t border-[var(--color-border)]">
                <td className="px-3 py-2 text-sm text-[var(--color-foreground)]">{row.department}</td>
                <td className="px-3 py-2 text-sm text-[var(--color-foreground)]">{row.year}</td>
                <td className="px-3 py-2 text-sm text-[var(--color-foreground)]">{row.total}</td>
              </tr>
            ))}
          </Table>
        ) : null}

        {chartBars.length > 0 ? (
          <div className="space-y-2 rounded-lg bg-[var(--color-muted)] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]">Breakdown</p>
            {chartBars.map((bar) => (
              <div key={bar.label} className="grid grid-cols-[140px_1fr_48px] items-center gap-3 text-xs">
                <span className="truncate font-medium text-[var(--color-foreground)]">{bar.label}</span>
                <div className="h-3 overflow-hidden rounded-full bg-gray-200">
                  <div className="h-full rounded-full bg-[var(--color-primary)]" style={{ width: `${bar.pct}%` }} />
                </div>
                <span className="text-right font-semibold text-[var(--color-foreground)]">{bar.count}</span>
              </div>
            ))}
          </div>
        ) : null}

        <Table headers={headers.map((header) => sentenceCase(header))}>
          {report.rows.length === 0 ? (
            <tr>
              <td colSpan={headers.length} className="px-3 py-6 text-center type-help">
                No rows match these filters.
              </td>
            </tr>
          ) : (
            report.rows.map((row, index) => (
              <tr key={index} className="border-t border-[var(--color-border)]">
                {headers.map((header) => (
                  <td key={header} className="px-3 py-2 text-sm text-[var(--color-foreground)]">
                    {header === "status" || header === "role" || header === "destination"
                      ? chartLabel(String(row[header] ?? "—"))
                      : String(row[header] ?? "—")}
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
