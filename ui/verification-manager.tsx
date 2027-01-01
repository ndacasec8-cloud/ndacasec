"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Select, Textarea } from "@/ui/field"
import { ReviewActions } from "@/ui/review-actions"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

export type VerificationCaseRow = {
  id: string
  accountId: string
  kind: string
  status: string
  evidenceDocumentId: string | null
  fullName: string | null
  email: string | null
  matricNumber: string | null
  createdAt: string
}

export type ImportHistoryRow = {
  id: string
  kind: string
  totalRows: number
  acceptedRows: number
  rejectedRows: number
  createdAt: string
}

export const VerificationManager = ({
  initialCases,
  initialImports,
}: {
  initialCases: VerificationCaseRow[]
  initialImports: ImportHistoryRow[]
}) => {
  const [cases, setCases] = useState(initialCases)
  const [imports, setImports] = useState(initialImports)
  const [kind, setKind] = useState<"student" | "alumni">("student")
  const [csv, setCsv] = useState("")
  const [importMessage, setImportMessage] = useState("")
  const [importError, setImportError] = useState("")
  const [importErrors, setImportErrors] = useState<{ line: number; message: string }[]>([])

  const runImport = async () => {
    setImportError("")
    setImportMessage("")
    setImportErrors([])
    if (!csv.trim()) {
      setImportError("Upload a CSV file or paste CSV rows first.")
      return
    }
    const response = await fetch("/api/admin/verification/import", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind, csv }),
    })
    const body = (await response.json()) as {
      error?: string
      accepted?: number
      rejected?: number
      errors?: { line: number; message: string }[]
    }
    if (!response.ok) {
      setImportError(body.error ?? "Import failed")
      return
    }
    setImportMessage(`Imported ${body.accepted ?? 0} rows (${body.rejected ?? 0} rejected).`)
    setImportErrors(body.errors ?? [])
    setImports((current) => [
      {
        id: crypto.randomUUID(),
        kind: kind === "student" ? "student_list" : "alumni_list",
        totalRows: (body.accepted ?? 0) + (body.rejected ?? 0),
        acceptedRows: body.accepted ?? 0,
        rejectedRows: body.rejected ?? 0,
        createdAt: new Date().toISOString(),
      },
      ...current,
    ])
  }

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">Pending verification queue</h2>
        <Table headers={["Student / Alumni", "Matric", "Kind", "Evidence", "Decision"]}>
          {cases.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-3 py-6 text-center text-sm text-gray-500">
                No pending verification cases.
              </td>
            </tr>
          ) : (
            cases.map((row) => (
              <tr key={row.id} className="border-t border-[var(--color-border)] align-top">
                <td className="px-3 py-3">
                  <p className="font-medium text-gray-900">{row.fullName ?? "Unknown account"}</p>
                  <p className="text-xs text-gray-500">{row.email ?? row.accountId}</p>
                </td>
                <td className="px-3 py-3 text-sm">{row.matricNumber ?? "—"}</td>
                <td className="px-3 py-3">
                  <StatusBadge status={row.kind} />
                </td>
                <td className="px-3 py-3 text-sm">
                  {row.evidenceDocumentId ? (
                    <a
                      href={`/api/files/${row.evidenceDocumentId}/download`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-[var(--color-primary)] underline"
                    >
                      View evidence
                    </a>
                  ) : (
                    <span className="text-gray-400">None</span>
                  )}
                </td>
                <td className="px-3 py-3">
                  <ReviewActions
                    endpoint={`/api/admin/verification/${row.id}`}
                    approveBody={{ decision: "approved" }}
                    rejectBody={{ decision: "rejected" }}
                    onDone={() => setCases((current) => current.filter((item) => item.id !== row.id))}
                  />
                </td>
              </tr>
            ))
          )}
        </Table>
      </section>

      <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Import student or alumni verification list</h2>
            <p className="text-sm text-gray-500">Upload a CSV to match registering students or graduating alumni automatically.</p>
          </div>
          <a
            href={`/api/admin/verification/import?kind=${kind}`}
            className="inline-flex min-h-10 items-center rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-800 hover:bg-gray-50"
          >
            Download {kind} CSV template
          </a>
        </div>

        {importMessage ? <Alert tone="success">{importMessage}</Alert> : null}
        {importError ? <Alert tone="error">{importError}</Alert> : null}

        <div className="grid gap-4 md:grid-cols-2">
          <Field id="list-kind" label="List type">
            <Select
              id="list-kind"
              value={kind}
              onChange={(event) => setKind(event.target.value as "student" | "alumni")}
            >
              <option value="student">Student list</option>
              <option value="alumni">Alumni list</option>
            </Select>
          </Field>
          <Field id="csv-file" label="Upload CSV file">
            <input
              id="csv-file"
              type="file"
              accept=".csv,text/csv"
              className="block w-full text-sm text-gray-700"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (!file) return
                void file.text().then((text) => setCsv(text))
              }}
            />
          </Field>
        </div>
        <Field id="csv-text" label="Or paste CSV content">
          <Textarea
            id="csv-text"
            rows={4}
            placeholder="matric_number,full_name,department,level,email"
            value={csv}
            onChange={(event) => setCsv(event.target.value)}
          />
        </Field>
        <Button type="button" onClick={() => void runImport()}>
          Import list
        </Button>

        {importErrors.length > 0 ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <p className="font-semibold">Row errors:</p>
            <ul className="mt-1 list-disc pl-4">
              {importErrors.map((err, idx) => (
                <li key={idx}>
                  Line {err.line}: {err.message}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {imports.length > 0 ? (
          <div className="pt-2">
            <h3 className="mb-2 text-sm font-semibold text-gray-800">Recent imports</h3>
            <Table headers={["Date", "Kind", "Total", "Accepted", "Rejected"]}>
              {imports.slice(0, 10).map((job) => (
                <tr key={job.id} className="border-t border-[var(--color-border)] text-sm">
                  <td className="px-3 py-2 text-xs text-gray-600">{job.createdAt.slice(0, 19).replace("T", " ")}</td>
                  <td className="px-3 py-2">{job.kind.replaceAll("_", " ")}</td>
                  <td className="px-3 py-2">{job.totalRows}</td>
                  <td className="px-3 py-2 text-emerald-700">{job.acceptedRows}</td>
                  <td className="px-3 py-2 text-red-700">{job.rejectedRows}</td>
                </tr>
              ))}
            </Table>
          </div>
        ) : null}
      </section>
    </div>
  )
}
