import { ClipboardList } from "lucide-react"
import { notFound } from "next/navigation"
import { requirePageRole } from "@/server/auth/page-guards"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { listOpportunityApplications } from "@/server/services/recruitment"
import { getSetting } from "@/server/services/settings"
import { EmptyState } from "@/ui/empty-state"
import { Field, Input, Select } from "@/ui/field"
import { FilterBar } from "@/ui/filter-bar"
import { formatDate } from "@/ui/format"
import { applicationStatusLabel } from "@/ui/labels"
import { LinkedCell } from "@/ui/linked-cell"
import { Pagination } from "@/ui/pagination"
import { buildHref, pageParam, textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"
import { academicSummary } from "@/ui/academic-summary"
import { departmentsForFaculty } from "@/school/campus"
import { StatusBadge } from "@/ui/status-badge"
import { Table } from "@/ui/table"

const STATUSES = [
  "submitted",
  "under_review",
  "shortlisted",
  "interview_scheduled",
  "selected",
  "rejected",
  "withdrawn",
] as const

export default async function EmployerInboxPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<SearchParams>
}) {
  const session = await requirePageRole(["employer"])
  const { id } = await params
  const queryParams = await searchParams
  const path = `/employer/opportunities/${id}/applications`
  const filters = {
    query: textParam(queryParams, "query"),
    status: textParam(queryParams, "status"),
    faculty: textParam(queryParams, "faculty"),
    department: textParam(queryParams, "department"),
    level: textParam(queryParams, "level"),
    graduationYear: textParam(queryParams, "graduationYear"),
    sort: textParam(queryParams, "sort"),
  }
  const sort = filters.sort === "status" || filters.sort === "department" ? filters.sort : "date"
  let inbox: Awaited<ReturnType<typeof listOpportunityApplications>>
  try {
    inbox = await listOpportunityApplications({
      actor: session.account,
      opportunityId: id,
      query: filters.query,
      status: filters.status,
      faculty: filters.faculty,
      department: filters.department,
      level: filters.level,
      graduationYear: filters.graduationYear ? Number(filters.graduationYear) : undefined,
      sort,
      page: pageParam(queryParams),
      pageSize: 20,
    })
  } catch {
    notFound()
  }
  const [school, statusLabels] = await Promise.all([getLiveSchoolConfig(), getSetting("applicationStatusLabels")])
  const labels =
    statusLabels && typeof statusLabels === "object" && !Array.isArray(statusLabels)
      ? (statusLabels as Record<string, string>)
      : {}
  const filtered = Boolean(filters.query || filters.status || filters.faculty || filters.department || filters.level || filters.graduationYear || (filters.sort && filters.sort !== "date"))
  const departmentOptions = departmentsForFaculty(school.faculties, filters.faculty)

  return (
    <RoleShell
      title="Applications"
      description="Applicants for this opportunity and their status."
    >
      <p className="mb-4">
        <a className="font-medium text-[var(--color-primary)] underline" href={`/api/employer/opportunities/${id}/applications?export=csv`}>
          Export CSV
        </a>
      </p>
      <FilterBar path={path} filtered={filtered}>
        <Field id="query" label="Find an applicant">
          <Input id="query" name="query" type="search" placeholder="Name or email" defaultValue={filters.query} />
        </Field>
        <Field id="status" label="Status">
          <Select id="status" name="status" defaultValue={filters.status ?? ""}>
            <option value="">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {applicationStatusLabel(status, labels)}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="faculty" label="Faculty">
          <Select id="faculty" name="faculty" defaultValue={filters.faculty ?? ""}>
            <option value="">All faculties</option>
            {school.faculties.map((faculty) => (
              <option key={faculty.name} value={faculty.name}>
                {faculty.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="department" label="Department">
          <Select id="department" name="department" defaultValue={filters.department ?? ""}>
            <option value="">All departments</option>
            {departmentOptions.map((department) => (
              <option key={department} value={department}>
                {department}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="level" label="Level">
          <Input id="level" name="level" defaultValue={filters.level ?? ""} placeholder="For example 400" />
        </Field>
        <Field id="graduationYear" label="Graduation year">
          <Input id="graduationYear" name="graduationYear" defaultValue={filters.graduationYear ?? ""} placeholder="YYYY" />
        </Field>
        <Field id="sort" label="Sort">
          <Select id="sort" name="sort" defaultValue={sort}>
            <option value="date">Newest first</option>
            <option value="status">Status</option>
            <option value="department">Department</option>
          </Select>
        </Field>
      </FilterBar>
      {inbox.rows.length === 0 ? (
        <EmptyState icon={<ClipboardList size={28} aria-hidden="true" />} title="No applications found">
          {filtered ? "Change or clear the filters to see more." : "Applications appear here when people apply."}
        </EmptyState>
      ) : (
        <Table headers={["Applicant", "Academic details", "Status", "Submitted"]}>
          {inbox.rows.map((row) => (
            <tr key={row.id} className="border-t border-[var(--color-border)]">
              <LinkedCell href={`/applications/${row.id}`} title={row.fullName} detail={row.email} />
              <td className="px-4 py-3">{academicSummary(row)}</td>
              <td className="px-4 py-3">
                <StatusBadge status={row.status} label={applicationStatusLabel(row.status, labels)} />
              </td>
              <td className="px-4 py-3">{formatDate(row.submittedAt)}</td>
            </tr>
          ))}
        </Table>
      )}
      <Pagination
        page={inbox.page}
        pageSize={inbox.pageSize}
        total={inbox.total}
        noun={{ one: "application", many: "applications" }}
        hrefFor={(page) => buildHref(path, { ...filters, sort, page })}
      />
    </RoleShell>
  )
}
