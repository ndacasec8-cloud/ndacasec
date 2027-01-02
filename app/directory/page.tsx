import Link from "next/link"
import { requirePageSession } from "@/server/auth/page-guards"
import {
  directoryConnectStats,
  getOwnDirectoryPreference,
  listFacultyOptions,
  listOwnConnections,
  searchAlumniDirectory,
} from "@/server/services/alumni-connect"
import { listPublishedStories } from "@/server/services/stories"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { DirectoryPreferenceForm, MentoringRequestForm } from "@/ui/alumni-forms"
import { INDUSTRIES, industryLabel, mentoringLabel } from "@/ui/alumni-fields"
import { Avatar } from "@/ui/avatar"
import { Button } from "@/ui/button"
import { ConnectButton } from "@/ui/connect-button"
import { FilterToolbar } from "@/ui/filter-toolbar"
import { textParam, type SearchParams } from "@/ui/query"
import { RoleShell } from "@/ui/role-shell"

const PATH = "/directory"

export default async function DirectoryPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await requirePageSession()
  if (
    session.account.role !== "student" &&
    session.account.role !== "alumni" &&
    session.account.role !== "casec_admin" &&
    session.account.role !== "system_admin"
  ) {
    return (
      <RoleShell title="Alumni directory">
        <p>The directory is available to signed-in students and alumni.</p>
      </RoleShell>
    )
  }
  const params = await searchParams
  const tab = textParam(params, "tab") ?? "directory"
  const filters = {
    query: textParam(params, "query"),
    employer: textParam(params, "employer"),
    industry: textParam(params, "industry"),
    jobType: textParam(params, "jobType"),
    faculty: textParam(params, "faculty"),
    department: textParam(params, "department"),
    graduationYear: textParam(params, "graduationYear"),
    tab,
  }
  const school = await getLiveSchoolConfig()
  const faculties = await listFacultyOptions()
  const rows = await searchAlumniDirectory({
    viewer: session.account,
    query: filters.query,
    employer: filters.employer,
    industry: filters.industry,
    jobType: filters.jobType,
    faculty: filters.faculty,
    department: filters.department,
    graduationYear: filters.graduationYear ? Number(filters.graduationYear) : undefined,
  })
  const stats = await directoryConnectStats(session.account)
  const stories = tab === "stories" ? await listPublishedStories() : []
  const mentors = rows.filter((row) => row.mentoringAvailable)
  const preference = session.account.role === "alumni" ? await getOwnDirectoryPreference(session.account) : null
  const connections =
    session.account.role === "student" || session.account.role === "alumni"
      ? await listOwnConnections(session.account)
      : { pending: [], received: [], connected: [] }
  const connectionFor = (accountId: string) =>
    [...connections.pending, ...connections.received, ...connections.connected].find(
      (row) => row.requesterAccountId === accountId || row.addresseeAccountId === accountId,
    ) ?? null
  const statItems = [
    { label: "Alumni in the directory", value: stats.alumni },
    { label: "Locations", value: stats.countries },
    { label: "Employers", value: stats.companies },
    { label: "Success stories", value: stats.stories },
  ].filter((item) => item.value > 0)

  return (
    <RoleShell title="Alumni Connect" description="Find graduates, read their work, and ask to connect.">
      {preference ? <DirectoryPreferenceForm initial={preference} /> : null}
      {statItems.length > 0 ? (
        <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {statItems.map((item) => (
            <div key={item.label} className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-4">
              <p className="text-2xl font-semibold text-[var(--color-heading)]">{item.value}</p>
              <p className="type-help">{item.label}</p>
            </div>
          ))}
        </div>
      ) : null}
      <div className="mb-6 flex flex-wrap gap-2">
        <Button href="/directory?tab=directory" variant={tab === "directory" ? "primary" : "secondary"}>Alumni directory</Button>
        <Button href="/directory?tab=stories" variant={tab === "stories" ? "primary" : "secondary"}>Success stories</Button>
        <Button href="/directory?tab=mentorship" variant={tab === "mentorship" ? "primary" : "secondary"}>Mentorship</Button>
        <Button href="/connections" variant="secondary">My connections</Button>
      </div>
      {tab === "stories" ? (
        stories.length === 0 ? (
          <p className="type-help">No success stories are published yet.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {stories.map((story) => (
              <blockquote key={story.id} className="rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-5">
                <p>{story.quote}</p>
                <footer className="mt-2 type-help">{story.attribution}</footer>
              </blockquote>
            ))}
          </div>
        )
      ) : (
        <>
          <FilterToolbar
            path={PATH}
            searchPlaceholder="Search by name, employer, or role"
            values={filters}
            preserve={{ tab }}
            resultCount={tab === "mentorship" ? mentors.length : rows.length}
            resultLabel="alumni"
            fields={[
              { key: "employer", label: "Employer", type: "text", emptyLabel: "Any employer", placeholder: "Employer" },
              {
                key: "industry",
                label: "Industry",
                type: "select",
                emptyLabel: "All industries",
                options: INDUSTRIES.map((item) => ({ value: item.value, label: item.label })),
              },
              {
                key: "faculty",
                label: "Faculty",
                type: faculties.length ? "select" : "text",
                emptyLabel: "All faculties",
                placeholder: "Faculty",
                options: faculties.map((faculty) => ({ value: faculty, label: faculty })),
              },
              {
                key: "department",
                label: "Department",
                type: "select",
                emptyLabel: "All departments",
                options: school.departments.map((department) => ({ value: department, label: department })),
              },
              { key: "graduationYear", label: "Year", type: "text", emptyLabel: "Any year", placeholder: "2024" },
            ]}
          />
          {(tab === "mentorship" ? mentors : rows).length === 0 ? (
            <p className="type-help">No alumni match these filters.</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {(tab === "mentorship" ? mentors : rows).map((row) => (
                <article key={row.accountId} className="flex flex-col rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-5">
                  <div className="flex items-start gap-3">
                    <Avatar
                      accountId={row.accountId}
                      name={row.fullName}
                      size={56}
                      ready={row.photoVisible && row.avatarReady}
                      version={row.avatarVersion}
                    />
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold text-[var(--color-heading)]">{row.fullName}</h2>
                      <p className="text-sm text-[var(--color-foreground)]">
                        {[row.jobTitle, row.currentEmployer].filter(Boolean).join(" @ ") || "Role not listed"}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-[var(--color-muted-foreground)]">
                    {[industryLabel(row.industry), row.faculty, row.department, row.programme, row.graduationYear, row.location]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p className="mt-2 inline-flex w-fit rounded-full bg-[var(--color-muted)] px-2 py-1 text-xs font-medium">
                    {mentoringLabel(row.mentoringAvailability)}
                  </p>
                  {tab === "mentorship" && row.shortBio ? <p className="mt-3 text-sm">{row.shortBio}</p> : null}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {session.account.id !== row.accountId &&
                    (session.account.role === "student" || session.account.role === "alumni") ? (
                      <ConnectButton
                        compact
                        addresseeAccountId={row.accountId}
                        viewerId={session.account.id}
                        connection={connectionFor(row.accountId)}
                      />
                    ) : null}
                    <Button href={`/directory/${row.accountId}`} variant="secondary">View profile</Button>
                  </div>
                  {tab === "mentorship" && session.account.role === "student" ? (
                    <div className="mt-3">
                      <MentoringRequestForm mentorAccountId={row.accountId} />
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </>
      )}
      <p className="mt-6">
        <Link href="/alumni-connect" className="text-[var(--color-link)] underline">Alumni counselling and public stories</Link>
      </p>
    </RoleShell>
  )
}
