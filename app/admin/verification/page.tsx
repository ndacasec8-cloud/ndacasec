import { BadgeCheck } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import { getSetting } from "@/server/services/settings"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { listImportHistory, searchVerificationCases } from "@/server/services/verification"
import { VerificationImport } from "@/ui/verification-import"
import { Alert } from "@/ui/alert"
import { Button } from "@/ui/button"
import { EmptyState } from "@/ui/empty-state"
import { Field, Select } from "@/ui/field"
import { FilterBar } from "@/ui/filter-bar"
import { formatDate } from "@/ui/format"
import { roleLabel, statusLabel } from "@/ui/labels"
import { Pagination } from "@/ui/pagination"
import { PersonCell } from "@/ui/person-cell"
import { buildHref, pageParam, pageSizeParam, textParam, type SearchParams } from "@/ui/query"
import { StudentAdminNav } from "@/ui/admin-section-nav"
import { RecordsTable } from "@/ui/records-table"
import { RoleShell } from "@/ui/role-shell"
import { SearchField } from "@/ui/search-field"
import { StatusBadge } from "@/ui/status-badge"

const PATH = "/admin/verification"
const WIDE = "hidden md:table-cell"

export default async function AdminVerificationPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requirePagePermission("users.manage")
  const params = await searchParams
  const pageSize = pageSizeParam(params)
  const status = textParam(params, "status") ?? "pending"
  const filters = { query: textParam(params, "query"), kind: textParam(params, "kind") }
  const [{ roleLabels }, required, result, imports] = await Promise.all([
    getLiveSchoolConfig(),
    getSetting("studentVerificationRequired"),
    searchVerificationCases({
      ...filters,
      status: status === "all" ? undefined : status,
      page: pageParam(params),
      pageSize,
    }),
    listImportHistory(),
  ])
  const filtered = Boolean(filters.query || filters.kind || status !== "pending")
  const queryParams = { ...filters, status, pageSize }
  const csvHref = buildHref("/api/admin/verification", {
    ...filters,
    status: status === "all" ? undefined : status,
    format: "csv",
  })

  return (
    <RoleShell
      title="Verification"
      description="Students and graduates who were not found on the school list. Check who they are before they can use the full portal. Those waiting longest come first."
      actions={<Button href={csvHref} variant="secondary">Export records</Button>}
    >
      <StudentAdminNav current="/admin/verification" />
      {required ? null : (
        <div className="mb-5">
          <Alert>Verification is turned off in the settings, so new people are accepted without a check.</Alert>
        </div>
      )}
      <FilterBar path={PATH} filtered={filtered}>
        <SearchField label="Find a person" placeholder="Name, email or matric number" defaultValue={filters.query} />
        <Field id="status" label="Status">
          <Select id="status" name="status" defaultValue={status}>
            {["pending", "approved", "rejected"].map((value) => (
              <option key={value} value={value}>{value === "pending" ? "Waiting for a decision" : statusLabel(value)}</option>
            ))}
            <option value="all">All</option>
          </Select>
        </Field>
        <Field id="kind" label="Checked as">
          <Select id="kind" name="kind" defaultValue={filters.kind ?? ""}>
            <option value="">Everyone</option>
            {["student", "alumni"].map((kind) => (
              <option key={kind} value={kind}>{roleLabel(kind, roleLabels)}</option>
            ))}
          </Select>
        </Field>
        <input type="hidden" name="pageSize" value={String(pageSize)} />
      </FilterBar>
      {result.rows.length === 0 ? (
        <EmptyState
          icon={<BadgeCheck size={28} aria-hidden="true" />}
          title={filtered ? "Nobody found" : "Nobody is waiting"}
          action={filtered ? <Button href={PATH} variant="secondary">Reset filters</Button> : undefined}
        >
          {filtered ? "Change or clear the filters to see more." : "People who need checking appear here."}
        </EmptyState>
      ) : (
        <RecordsTable
          exportFilename="verification-selected.csv"
          exportHeaders={["Name", "Matric", "Department", "Kind", "Status", "Since"]}
          headers={[
            "Person",
            { label: "Department", className: WIDE },
            { label: "Checked as", className: WIDE },
            "Status",
            { label: "Since", className: WIDE },
          ]}
          rows={result.rows.map((row) => ({
            id: row.id,
            exportValues: [
              row.fullName,
              row.matricNumber ?? "No matric number",
              row.department || "Not provided",
              roleLabel(row.kind, roleLabels),
              row.status,
              formatDate(row.createdAt),
            ],
            cells: [
              <PersonCell
                key="person"
                href={`${PATH}/${row.id}`}
                name={row.fullName}
                detail={row.matricNumber ?? "No matric number"}
                badge={row.status === "pending" ? { status: "pending_review", label: "Waiting" } : undefined}
              />,
              <span key="department" className={WIDE}>{row.department || "Not provided"}</span>,
              <span key="kind" className={WIDE}>{roleLabel(row.kind, roleLabels)}</span>,
              <StatusBadge key="status" status={row.status} />,
              <span key="since" className={`whitespace-nowrap ${WIDE}`}>{formatDate(row.createdAt)}</span>,
            ],
            actions: [
              { label: "View profile", href: `${PATH}/${row.id}` },
              { label: "Edit record", href: `${PATH}/${row.id}` },
            ],
          }))}
        />
      )}
      <Pagination
        page={result.page}
        pageSize={result.pageSize}
        total={result.total}
        noun={{ one: "person", many: "people" }}
        hrefFor={(page) => buildHref(PATH, { ...queryParams, page })}
        path={PATH}
        params={queryParams}
      />
      <div className="mt-8">
        <VerificationImport
          initialImports={imports.map((job) => ({
            id: job.id,
            kind: job.kind,
            acceptedRows: job.acceptedCount,
            rejectedRows: job.rejectedCount,
            createdAt: job.createdAt.toISOString(),
            importedBy: job.importedBy,
          }))}
        />
      </div>
    </RoleShell>
  )
}
