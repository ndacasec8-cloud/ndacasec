import Link from "next/link"
import { notFound } from "next/navigation"
import { requirePagePermission } from "@/server/auth/page-guards"
import { getAccountById } from "@/server/services/accounts"
import { listApplicationsForAccount } from "@/server/services/applications"
import { listBookingsForAccount } from "@/server/services/counselling"
import { getPublishedDocument } from "@/server/services/overlay"
import { getProfileForAccount } from "@/server/services/profiles"
import { searchSiwes } from "@/server/services/siwes"
import { StudentAdminNav } from "@/ui/admin-section-nav"
import { AlumniConvertForm } from "@/ui/alumni-convert-form"
import { DocumentLinks } from "@/ui/document-links"
import { FactList } from "@/ui/fact-list"
import { formatDate } from "@/ui/format"
import { roleLabel } from "@/ui/labels"
import { Button } from "@/ui/button"
import { BackLink } from "@/ui/page-intro"
import { RoleShell } from "@/ui/role-shell"
import { SectionCard } from "@/ui/section-card"
import { StatusBadge } from "@/ui/status-badge"

export default async function AdminStudentPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePagePermission("users.manage")
  const { id } = await params
  const account = await getAccountById(id)
  if (!account || (account.role !== "student" && account.role !== "alumni")) notFound()
  const profile = await getProfileForAccount(account.id, session.account).catch(() => null)
  if (!profile) notFound()
  const [overlay, applications, bookings, placements] = await Promise.all([
    getPublishedDocument(),
    listApplicationsForAccount(session.account, account.id).catch(() => []),
    listBookingsForAccount(session.account, account.id).catch(() => []),
    account.role === "student"
      ? searchSiwes({ actor: session.account, studentAccountId: account.id }).catch(() => [])
      : Promise.resolve([]),
  ])
  const files = profile.documents.map((file) => ({
    documentId: file.id,
    kind: file.kind,
    filename: file.filename,
  }))

  return (
    <RoleShell
      title={account.fullName}
      description="Profile, documents, applications, and the services already recorded for this person."
      actions={
        <>
          <Button href={`mailto:${account.email}`} variant="secondary">Contact</Button>
          <Button href={`/admin/users/${account.id}`} variant="secondary">Edit record</Button>
        </>
      }
    >
      <StudentAdminNav current="/admin/students" />
      <BackLink href="/admin/students">All students and graduates</BackLink>
      <div className="space-y-6">
        <SectionCard title="Profile">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <StatusBadge status={account.status} />
            <span className="text-sm text-gray-700">{roleLabel(account.role, overlay.campus.roleLabels)}</span>
            <Button href={`/admin/users/${account.id}`} variant="secondary">Open the account record</Button>
          </div>
          <FactList
            facts={[
              { label: "Email", value: account.email },
              { label: "Department", value: profile.department },
              { label: "Programme", value: profile.programme },
              { label: "Level", value: profile.level },
              { label: "Academic status", value: profile.academicStatus },
              { label: "Graduation year", value: profile.graduationYear },
              { label: "Matric number", value: profile.matricNumber },
              { label: "Phone", value: profile.phone },
              { label: "Profile complete", value: `${profile.completeness}%` },
              { label: "Still missing", value: profile.missing.length ? profile.missing.join(", ") : "Nothing" },
            ]}
          />
        </SectionCard>
        <SectionCard title="Documents">
          {files.length === 0 ? (
            <p className="text-sm text-gray-700">No profile documents have been uploaded.</p>
          ) : (
            <DocumentLinks files={files} labels={overlay.profile.labels} />
          )}
        </SectionCard>
        <SectionCard title="Applications">
          {applications.length === 0 ? (
            <p className="text-sm text-gray-700">This person has not applied for an opportunity.</p>
          ) : (
            <ul className="divide-y divide-gray-200">
              {applications.map((application) => (
                <li key={application.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <Link href={`/admin/applications/${application.id}`} className="font-medium text-[var(--color-primary)] underline">
                    {application.title}
                  </Link>
                  <span className="flex items-center gap-3">
                    <StatusBadge status={application.status} />
                    <span className="text-gray-600">{formatDate(application.submittedAt)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
        <div className="grid gap-6 lg:grid-cols-2">
          <SectionCard title="Counselling">
            {bookings.length === 0 ? (
              <p className="text-sm text-gray-700">No counselling bookings.</p>
            ) : (
              <ul className="divide-y divide-gray-200">
                {bookings.map((booking) => (
                  <li key={booking.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <span>{booking.purpose}</span>
                    <span className="flex items-center gap-3">
                      <StatusBadge status={booking.status} />
                      <span className="text-gray-600">{formatDate(booking.startsAt)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
          <SectionCard title="Industrial training">
            {placements.length === 0 ? (
              <p className="text-sm text-gray-700">No industrial training record.</p>
            ) : (
              <ul className="divide-y divide-gray-200">
                {placements.map((placement) => (
                  <li key={placement.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <span>{placement.organisationName || "Placement not named yet"}</span>
                    <StatusBadge status={placement.status} />
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>
        {account.role === "student" && account.status === "active" ? (
          <SectionCard title="Graduation">
            <AlumniConvertForm accountId={account.id} name={account.fullName} />
          </SectionCard>
        ) : null}
      </div>
    </RoleShell>
  )
}
