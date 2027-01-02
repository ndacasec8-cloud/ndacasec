"use client"

import { useRouter } from "next/navigation"
import { Button } from "@/ui/button"
import { Field, Select } from "@/ui/field"
import { sentenceCase, statusLabel } from "@/ui/labels"
import { buildHref } from "@/ui/query"
import { Table } from "@/ui/table"

export type ReportData = {
  title: string
  total: number
  rows: Record<string, unknown>[]
  summary?: { department: string; year: string; total: number }[]
}

const REPORT_HELP: Record<string, string> = {
  users: "Active student and alumni accounts with department and join date.",
  employers: "Employer organisations and approval status.",
  opportunities: "Job and internship listings by category and status.",
  applications: "Applications with applicant, listing, and recruitment status.",
  interviews: "Scheduled interviews linked to applications.",
  appointments: "Counselling booking requests and confirmed sessions.",
  siwes: "Industrial training placements and request status.",
  seasons: "Graduate-trainee seasons and open or closed status.",
  clinic: "CV clinic cases submitted for review.",
  readiness: "Latest readiness scores by student or graduate.",
  outcomes: "Graduate destination surveys, with a department and year summary.",
}

const chartLabel = (value: string) => {
  const labelled = statusLabel(value)
  return labelled === sentenceCase(value) || labelled !== value ? labelled : sentenceCase(value)
}

export const AdminReportsViewer = ({
  titles,
  selectedKey,
  report,
  filterQuery,
}: {
  titles: Record<string, string>
  selectedKey: string
  report: ReportData
  filterQuery: Record<string, string | undefined>
}) => {
  const router = useRouter()

  const downloadQuery = (format: "csv" | "pdf") => {
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(filterQuery)) {
      if (value && value.trim()) params.set(key, value.trim())
    }
    params.set("format", format)
    return params.toString()
  }

  const headers = report.rows[0] ? Object.keys(report.rows[0]) : ["No records"]

  return (
    <div className="space-y-6">
      <div className="max-w-xl">
        <Field id="report-type" label="Report type" hint="Choose one report, then download every matching row.">
          <Select
            id="report-type"
            value={selectedKey}
            onChange={(event) =>
              router.push(buildHref("/admin/reports", { ...filterQuery, key: event.target.value }))
            }
          >
            {Object.entries(titles).map(([key, title]) => (
              <option key={key} value={key}>
                {title}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <section className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--color-heading)]">{report.title}</h2>
            <p className="mt-1 type-help">{REPORT_HELP[selectedKey] ?? "Centre analytics export."}</p>
            <p className="mt-2 text-sm font-medium text-[var(--color-foreground)]">
              {report.total} matching {report.total === 1 ? "record" : "records"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button href={`/api/reports?${downloadQuery("csv")}`} variant="secondary">
              Download CSV
            </Button>
            <Button href={`/api/reports?${downloadQuery("pdf")}`}>Download PDF</Button>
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

        <Table headers={headers.map((header) => sentenceCase(header))}>
          {report.rows.length === 0 ? (
            <tr>
              <td colSpan={headers.length} className="px-3 py-6 text-center type-help">
                No rows match these filters.
              </td>
            </tr>
          ) : (
            report.rows.slice(0, 200).map((row, index) => (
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
        {report.rows.length > 200 ? (
          <p className="type-help">Showing the first 200 rows on screen. Downloads include every matching row.</p>
        ) : null}
      </section>
    </div>
  )
}
