import { requirePageSession } from "@/server/auth/page-guards"
import { listFacultyOptions } from "@/server/services/alumni-connect"
import { getOwnMentorProfile, searchMentors } from "@/server/services/mentorship"
import { INDUSTRIES, MENTORING_AVAILABILITY, industryLabel, mentoringLabel } from "@/ui/alumni-fields"
import { Avatar } from "@/ui/avatar"
import { Button } from "@/ui/button"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { MentorProfileForm } from "@/ui/mentor-profile-form"
import { MentorshipRequestForm } from "@/ui/mentorship-request-form"
import { textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"

const PATH = "/mentorship"

export default async function MentorshipPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePageSession()
  const params = await searchParams
  const filters = {
    query: textParam(params, "query"),
    expertise: textParam(params, "expertise"),
    industry: textParam(params, "industry"),
    availability: textParam(params, "availability"),
    faculty: textParam(params, "faculty"),
  }
  const faculties = await listFacultyOptions()
  const rows = await searchMentors({ viewer: session.account, ...filters })
  const own =
    session.account.role === "alumni" || session.account.role === "counsellor"
      ? await getOwnMentorProfile(session.account)
      : null
  return (
    <RoleShell title="Mentorship hub" description="Find a mentor by expertise, industry, and availability.">
      {own ? <MentorProfileForm initial={own} /> : null}
      <div className="mb-4">
        <Button href="/my-mentorship" variant="secondary">My mentorship</Button>
      </div>
      <FilterToolbar
        path={PATH}
        searchPlaceholder="Search mentors"
        values={filters}
        resultCount={rows.length}
        resultLabel="mentors"
        fields={[
          { key: "expertise", label: "Expertise", type: "text", emptyLabel: "Any expertise", placeholder: "Expertise" },
          {
            key: "industry",
            label: "Industry",
            type: "select",
            emptyLabel: "All industries",
            options: INDUSTRIES.map((item) => ({ value: item.value, label: item.label })),
          },
          {
            key: "availability",
            label: "Availability",
            type: "select",
            emptyLabel: "Any availability",
            options: MENTORING_AVAILABILITY.map((item) => ({ value: item.value, label: item.label })),
          },
          {
            key: "faculty",
            label: "Faculty",
            type: faculties.length ? "select" : "text",
            emptyLabel: "All faculties",
            placeholder: "Faculty",
            options: faculties.map((faculty) => ({ value: faculty, label: faculty })),
          },
        ]}
      />
      {rows.length === 0 ? (
        <p className="type-help">No mentors match these filters.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((row) => (
            <article key={row.accountId} className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-5">
              <div className="flex items-start gap-3">
                <Avatar accountId={row.accountId} name={row.fullName} size={56} ready={row.avatarReady} version={row.avatarVersion} />
                <div>
                  <h2 className="font-semibold text-[var(--color-heading)]">{row.fullName}</h2>
                  <p className="text-sm">{[row.jobTitle, row.employer].filter(Boolean).join(" @ ") || row.role}</p>
                </div>
              </div>
              <p className="mt-3 type-help">{[industryLabel(row.industry), row.faculty, row.department].filter(Boolean).join(" · ")}</p>
              <p className="mt-2 text-sm">{row.bio || "No bio yet."}</p>
              <p className="mt-2 text-xs">{row.expertise.join(", ")}</p>
              <p className="mt-2 inline-flex rounded-full bg-[var(--color-muted)] px-2 py-1 text-xs">{mentoringLabel(row.availability)}</p>
              {session.account.id !== row.accountId && (session.account.role === "student" || session.account.role === "alumni") ? (
                <MentorshipRequestForm mentorAccountId={row.accountId} />
              ) : null}
            </article>
          ))}
        </div>
      )}
    </RoleShell>
  )
}
