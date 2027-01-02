import Link from "next/link"
import { requirePageRole } from "@/server/auth/page-guards"
import { getEmployerOnboarding } from "@/server/services/employers"
import { listOwnOpportunities } from "@/server/services/opportunities"
import { formatDate } from "@/ui/format"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { OpportunityForm } from "@/ui/opportunity-form"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function EmployerOpportunitiesPage() {
  const session = await requirePageRole(["employer"])
  const [rows, onboarding, school] = await Promise.all([
    listOwnOpportunities(session.account),
    getEmployerOnboarding(session.account),
    getLiveSchoolConfig(),
  ])
  const approved = onboarding.organisation.status === "approved"
  const disabledReason = approved
    ? undefined
    : onboarding.organisation.status === "pending_review"
      ? "Pending approval. You cannot publish listings until the centre approves this organisation."
      : "Complete your organisation profile and CAC pack, then wait for centre approval before publishing listings."
  return (
    <RoleShell
      title="Your opportunities"
      description="Listings your organisation has posted."
    >
      <OpportunityForm disabledReason={disabledReason} faculties={school.faculties} />
      <Table headers={["Title", "Status", "Deadline"]}>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={3} className="px-3 py-6 text-center type-help">
              No listings yet.{" "}
              {approved ? (
                <Link href="/employer/opportunities" className="underline">
                  Submit a listing above
                </Link>
              ) : (
                <Link href="/employer" className="underline">
                  Check organisation status
                </Link>
              )}
            </td>
          </tr>
        ) : (
          rows.map((row) => (
            <tr key={row.id} className="border-t border-[var(--color-border)]">
              <td className="px-3 py-3">
                <Link href={`/employer/opportunities/${row.id}/applications`} className="underline">
                  {row.title}
                </Link>
              </td>
              <td className="px-3 py-3">{row.status}</td>
              <td className="px-3 py-3">{formatDate(row.deadline)}</td>
            </tr>
          ))
        )}
      </Table>
    </RoleShell>
  )
}
