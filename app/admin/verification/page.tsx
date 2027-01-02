import { BadgeCheck } from "lucide-react"
import { requirePagePermission } from "@/server/auth/page-guards"
import { getSetting } from "@/server/services/settings"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { listImportHistory, searchVerificationCases } from "@/server/services/verification"
import { VerificationImport } from "@/ui/verification-import"
import { Alert } from "@/ui/alert"
import { EmptyState } from "@/ui/empty-state"
import { Field, Input, Select } from "@/ui/field"
import { FilterBar } from "@/ui/filter-bar"
import { formatDate } from "@/ui/format"
import { roleLabel, statusLabel } from "@/ui/labels"
import { LinkedCell } from "@/ui/linked-cell"
import { PageIntro } from "@/ui/page-intro"
import { Pagination } from "@/ui/pagination"
import { buildHref, pageParam, textParam, type SearchParams } from "@/ui/query"
import { StudentAdminNav } from "@/ui/admin-section-nav"
import { RoleShell } from "@/ui/role-shell"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

const PATH = "/admin/verification"
const WIDE = "hidden md:table-cell"

export default async function AdminVerificationPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requirePagePermission("users.manage")
  const params = await searchParams
  const status = textParam(params, "status") ?? "pending"
  const filters = { query: textParam(params, "query"), kind: textParam(params, "kind") }
  const [{ roleLabels }, required, result, imports] = await Promise.all([
    getLiveSchoolConfig(),
    getSetting("studentVerificationRequired"),
    searchVerificationCases({
      ...filters,
      status: status === "all" ? undefined : status,
      page: pageParam(params),
      pageSize: 20,
    }),
    listImportHistory(),
  ])
  const filtered = Boolean(filters.query || filters.kind || status !== "pending")

  return (
    <RoleShell title="Verification">
      <StudentAdminNav current="/admin/verification" />
      <PageIntro
        action={
          <a
            href={buildHref("/api/admin/verification", { ...filters, status: status === "all" ? undefined : status, format: "csv" })}
            className="inline-flex min-h-11 items-center text-sm font-medium text-[var(--color-primary)] underline"
          >
            Download this queue
          </a>
        }
      >
        Students and graduates who were not found on the school list. Check who they are before they can use the full portal. Those waiting longest come first.
      </PageIntro>
      {required ? null : (
        <div className="mb-5">
          <Alert>Verification is turned off in the settings, so new people are accepted without a check.</Alert>
        </div>
      )}
      <FilterBar path={PATH} filtered={filtered}>
        <Field id="query" label="Find a person">
          <Input id="query" name="query" type="search" placeholder="Name, email or matric number" defaultValue={filters.query} />
        </Field>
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
      </FilterBar>
      {result.rows.length === 0 ? (
        <EmptyState icon={<BadgeCheck size={28} aria-hidden="true" />} title={filtered ? "Nobody found" : "Nobody is waiting"}>
          {filtered ? "Change or clear the filters to see more." : "People who need checking appear here."}
        </EmptyState>
      ) : (
        <Table
          headers={[
            "Person",
            { label: "Department", className: WIDE },
            { label: "Checked as", className: WIDE },
            "Status",
            { label: "Since", className: WIDE },
          ]}
        >
          {result.rows.map((row) => (
            <tr key={row.id} className="border-t border-gray-200">
              <LinkedCell href={`${PATH}/${row.id}`} title={row.fullName} detail={row.matricNumber ?? "No matric number"} />
              <td className={`px-4 py-3 ${WIDE}`}>{row.department || "Not provided"}</td>
              <td className={`px-4 py-3 ${WIDE}`}>{roleLabel(row.kind, roleLabels)}</td>
              <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
              <td className={`whitespace-nowrap px-4 py-3 ${WIDE}`}>{formatDate(row.createdAt)}</td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination
        page={result.page}
        pageSize={result.pageSize}
        total={result.total}
        noun={{ one: "person", many: "people" }}
        hrefFor={(page) => buildHref(PATH, { ...filters, status, page })}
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
