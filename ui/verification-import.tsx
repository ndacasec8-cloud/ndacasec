"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Select, Textarea } from "@/ui/field"
import { FileUpload } from "@/ui/file-upload"
import { formatDateTime } from "@/ui/format"
import { Table } from "@/ui/table"

export type ImportHistoryRow = {
  id: string
  kind: string
  acceptedRows: number
  rejectedRows: number
  createdAt: string
  importedBy: string | null
}

const kindLabel = (kind: string) => (kind === "alumni_list" || kind === "alumni" ? "Graduate list" : "Student list")

export const VerificationImport = ({ initialImports }: { initialImports: ImportHistoryRow[] }) => {
  const router = useRouter()
  const [imports, setImports] = useState(initialImports)
  const [kind, setKind] = useState<"student" | "alumni">("student")
  const [csv, setCsv] = useState("")
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [rowErrors, setRowErrors] = useState<{ line: number; message: string }[]>([])
  const [busy, setBusy] = useState(false)

  const runImport = async () => {
    setError("")
    setMessage("")
    setRowErrors([])
    if (!csv.trim()) {
      setError("Choose a CSV file or paste the list first.")
      return
    }
    setBusy(true)
    const response = await fetch("/api/admin/verification/import", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind, csv }),
    })
    const body = (await response.json()) as {
      error?: string
      accepted?: number
      errors?: { line: number; message: string }[]
    }
    setBusy(false)
    if (!response.ok) {
      setError(body.error ?? "The list could not be imported")
      return
    }
    const rejected = body.errors?.length ?? 0
    setMessage(`Imported ${body.accepted ?? 0} rows. ${rejected} ${rejected === 1 ? "row was" : "rows were"} left out.`)
    setRowErrors(body.errors ?? [])
    setCsv("")
    setImports((current) => [
      {
        id: crypto.randomUUID(),
        kind: kind === "student" ? "student_list" : "alumni_list",
        acceptedRows: body.accepted ?? 0,
        rejectedRows: rejected,
        createdAt: new Date().toISOString(),
        importedBy: null,
      },
      ...current,
    ])
    router.refresh()
  }

  return (
    <section className="space-y-4 rounded border border-[var(--color-border)] bg-[var(--color-card)] p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[var(--color-heading)]">School lists</h2>
          <p className="mt-1 max-w-2xl type-help">
            Upload the current student or graduate list. People whose matric number and name match the latest list are accepted without a manual check.
          </p>
        </div>
        <a
          href={`/api/admin/verification/import?kind=${kind}`}
          className="inline-flex min-h-11 items-center text-sm font-medium text-[var(--color-primary)] underline"
        >
          Download {kind === "alumni" ? "graduate" : "student"} template
        </a>
      </div>

      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}

      <div className="grid gap-4 md:grid-cols-2">
        <Field id="list-kind" label="List type">
          <Select id="list-kind" value={kind} onChange={(event) => setKind(event.target.value as "student" | "alumni")}>
            <option value="student">Student list</option>
            <option value="alumni">Graduate list</option>
          </Select>
        </Field>
        <Field id="csv-file" label="CSV file" hint="The first row must be the column names.">
          <FileUpload
            id="csv-file"
            accept=".csv,text/csv"
            showEmptyHint={false}
            onFileChange={(file) => {
              if (!file) return
              void file.text().then((text) => setCsv(text))
            }}
          />
        </Field>
      </div>
      <Field id="csv-text" label="Or paste the list">
        <Textarea
          id="csv-text"
          rows={4}
          placeholder={kind === "alumni" ? "matric_number,full_name,department,graduation_year,email" : "matric_number,full_name,department,level,email"}
          value={csv}
          onChange={(event) => setCsv(event.target.value)}
        />
      </Field>
      <Button type="button" disabled={busy} onClick={() => void runImport()}>
        {busy ? "Importing…" : "Import list"}
      </Button>

      {rowErrors.length > 0 ? (
        <div className="rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
          <p className="font-semibold">Rows that were not imported</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {rowErrors.map((item) => (
              <li key={`${item.line}-${item.message}`}>Line {item.line}: {item.message}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {imports.length > 0 ? (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-[var(--color-heading)]">Recent imports</h3>
          <Table headers={["When", "List", "Imported", "Left out", "Imported by"]}>
            {imports.slice(0, 10).map((job) => (
              <tr key={job.id} className="border-t border-[var(--color-border)] text-sm">
                <td className="whitespace-nowrap px-4 py-3">{formatDateTime(new Date(job.createdAt))}</td>
                <td className="px-4 py-3">{kindLabel(job.kind)}</td>
                <td className="px-4 py-3">{job.acceptedRows}</td>
                <td className="px-4 py-3">{job.rejectedRows}</td>
                <td className="px-4 py-3">{job.importedBy ?? "You"}</td>
              </tr>
            ))}
          </Table>
        </div>
      ) : null}
    </section>
  )
}
