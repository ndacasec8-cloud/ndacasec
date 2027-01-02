import { FileText } from "lucide-react"
import { ROLES } from "@/server/auth/roles"
import { requirePagePermission } from "@/server/auth/page-guards"
import { searchAdminDocuments } from "@/server/services/documents"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { Button } from "@/ui/button"
import { EmptyState } from "@/ui/empty-state"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { formatDate } from "@/ui/format"
import { roleLabel, statusLabel } from "@/ui/labels"
import { Pagination } from "@/ui/pagination"
import { PersonCell } from "@/ui/person-cell"
import { buildHref, pageParam, pageSizeParam, textParam, type SearchParams } from "@/ui/query"
import { RecordsTable } from "@/ui/records-table"
import { RoleShell } from "@/ui/role-shell"
import { StatusBadge } from "@/ui/status-badge"

const PATH = "/admin/documents"
const WIDE = "hidden md:table-cell"
const PURPOSES = [
  "cv",
  "verification_evidence",
  "supporting_document",
  "cac_certificate",
  "company_profile",
  "application_file",
  "siwes_form",
  "siwes_report",
  "career_resource",
  "account_document",
]

export default async function AdminDocumentsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requirePagePermission("users.manage")
  const params = await searchParams
  const pageSize = pageSizeParam(params)
  const filters = {
    query: textParam(params, "query"),
    purpose: textParam(params, "purpose"),
    ownerRole: textParam(params, "ownerRole"),
    status: textParam(params, "status"),
  }
  const [{ roleLabels }, result] = await Promise.all([
    getLiveSchoolConfig(),
    searchAdminDocuments({ ...filters, page: pageParam(params), pageSize }),
  ])
  const filtered = Object.values(filters).some(Boolean)
  const queryParams = { ...filters, pageSize }

  return (
    <RoleShell
      title="Documents"
      description="Uploaded files across students, graduates, employers, and centre services."
    >
      <FilterToolbar
        path={PATH}
        searchPlaceholder="Search documents..."
        values={filters}
        preserve={{ pageSize }}
        resultCount={result.total}
        resultLabel="records"
        fields={[
          {
            key: "purpose",
            label: "Type",
            type: "select",
            emptyLabel: "All",
            options: PURPOSES.map((purpose) => ({ value: purpose, label: statusLabel(purpose) })),
          },
          {
            key: "ownerRole",
            label: "Owner role",
            type: "select",
            emptyLabel: "All",
            options: ROLES.map((role) => ({ value: role, label: roleLabel(role, roleLabels) })),
          },
          {
            key: "status",
            label: "Status",
            type: "select",
            emptyLabel: "All",
            options: ["pending", "ready", "rejected"].map((status) => ({ value: status, label: statusLabel(status) })),
          },
        ]}
      />
      {result.rows.length === 0 ? (
        <EmptyState
          icon={<FileText size={28} aria-hidden="true" />}
          title="No documents found"
          action={filtered ? <Button href={PATH} variant="secondary">Reset filters</Button> : undefined}
        >
          {filtered ? "Change or clear the filters to see more." : "Uploaded files appear here after people attach them."}
        </EmptyState>
      ) : (
        <RecordsTable
          exportFilename="documents-selected.csv"
          exportHeaders={["Filename", "Type", "Owner", "Role", "Status", "Uploaded"]}
          headers={["Document", { label: "Owner", className: WIDE }, "Status", { label: "Uploaded", className: WIDE }]}
          rows={result.rows.map((row) => ({
            id: row.id,
            exportValues: [
              row.filename,
              row.purpose,
              row.ownerName,
              row.ownerRole,
              row.status,
              formatDate(row.createdAt),
            ],
            cells: [
              <PersonCell
                key="document"
                href={`/api/files/${row.id}/content`}
                name={row.filename}
                detail={statusLabel(row.purpose)}
              />,
              <span key="owner" className={WIDE}>
                {row.ownerName}
                <span className="type-help mt-0.5 block">{roleLabel(row.ownerRole, roleLabels)}</span>
              </span>,
              <StatusBadge key="status" status={row.status} />,
              <span key="uploaded" className={`whitespace-nowrap ${WIDE}`}>{formatDate(row.createdAt)}</span>,
            ],
            actions: [
              { label: "Download", href: `/api/files/${row.id}/content` },
            ],
          }))}
        />
      )}
      <Pagination
        page={result.page}
        pageSize={result.pageSize}
        total={result.total}
        noun={{ one: "document", many: "documents" }}
        hrefFor={(page) => buildHref(PATH, { ...queryParams, page })}
        path={PATH}
        params={queryParams}
      />
    </RoleShell>
  )
}
