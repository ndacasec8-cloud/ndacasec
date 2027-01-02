"use client"

import { useState } from "react"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { Field, Select, Textarea } from "@/ui/field"
import { FileUpload } from "@/ui/file-upload"

type MigrationKind = "students" | "employers" | "opportunities" | "alumni"

export const AdminMigrationManager = () => {
  const [kind, setKind] = useState<MigrationKind>("students")
  const [csv, setCsv] = useState("")
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [errors, setErrors] = useState<{ line: number; message: string }[]>([])

  const runImport = async () => {
    setError("")
    setMessage("")
    setErrors([])
    if (!csv.trim()) {
      setError("Upload a CSV file or paste CSV rows first.")
      return
    }
    const response = await fetch("/api/admin/migration", {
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
      setError(body.error ?? "Migration import failed")
      return
    }
    setMessage(`Imported ${body.accepted ?? 0} ${kind} records (${body.rejected ?? 0} rejected).`)
    setErrors(body.errors ?? [])
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
        Recommended import order: <strong>1. Students → 2. Employers → 3. Open opportunities → 4. Alumni</strong>. Imported users receive an invitation link to set their password.
      </div>
      {message ? <Alert tone="success">{message}</Alert> : null}
      {error ? <Alert tone="error">{error}</Alert> : null}

      <section className="space-y-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Field id="mig-kind" label="Import dataset">
            <Select id="mig-kind" value={kind} onChange={(e) => setKind(e.target.value as MigrationKind)}>
              <option value="students">Students</option>
              <option value="employers">Employers</option>
              <option value="opportunities">Open opportunities</option>
              <option value="alumni">Alumni</option>
            </Select>
          </Field>
          <a
            href={`/api/admin/migration?kind=${kind}`}
            className="ui-button ui-button-secondary"
          >
            Download {kind} CSV template
          </a>
        </div>

        <Field id="mig-file" label="Upload CSV file">
          <FileUpload
            id="mig-file"
            accept=".csv,text/csv"
            showEmptyHint={false}
            onFileChange={(file) => {
              if (!file) return
              void file.text().then((text) => setCsv(text))
            }}
          />
        </Field>
        <Field id="mig-csv" label="Or paste CSV content">
          <Textarea id="mig-csv" rows={6} value={csv} onChange={(e) => setCsv(e.target.value)} />
        </Field>
        <Button type="button" onClick={() => void runImport()}>
          Run migration import
        </Button>

        {errors.length > 0 ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <p className="font-semibold">Row errors:</p>
            <ul className="mt-1 list-disc pl-4">
              {errors.map((err, idx) => (
                <li key={idx}>
                  Line {err.line}: {err.message}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>
    </div>
  )
}
