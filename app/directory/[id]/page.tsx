import { notFound } from "next/navigation"
import { requirePageSession } from "@/server/auth/page-guards"
import { getDirectoryProfile } from "@/server/services/alumni-connect"
import { industryLabel, jobTypeLabel, mentoringLabel } from "@/ui/alumni-fields"
import { Avatar } from "@/ui/avatar"
import { Button } from "@/ui/button"
import { ConnectButton } from "@/ui/connect-button"
import { RoleShell } from "@/ui/role-shell"
import { SectionCard } from "@/ui/section-card"

export default async function DirectoryProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePageSession()
  const { id } = await params
  let profile: Awaited<ReturnType<typeof getDirectoryProfile>> | null = null
  try {
    profile = await getDirectoryProfile(session.account, id)
  } catch {
    notFound()
  }
  if (!profile) notFound()
  const roleLine = [profile.jobTitle, profile.currentEmployer].filter(Boolean).join(" @ ")
  return (
    <RoleShell title={profile.fullName} description={roleLine || "Alumni profile"}>
      <div className="mb-6 flex flex-wrap items-start gap-4 rounded-[var(--radius)] border border-[var(--color-border)] bg-[var(--color-card)] p-5">
        <Avatar
          accountId={profile.accountId}
          name={profile.fullName}
          size={88}
          ready={profile.photoVisible && profile.avatarReady}
          version={profile.avatarVersion}
        />
        <div className="min-w-0 flex-1">
          <h2 className="text-2xl font-semibold text-[var(--color-heading)]">{profile.fullName}</h2>
          <p className="mt-1">{roleLine || "Role not listed"}</p>
          <p className="mt-2 type-help">
            {[industryLabel(profile.industry), jobTypeLabel(profile.jobType), profile.faculty, profile.department, profile.programme, profile.graduationYear, profile.location]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p className="mt-2 inline-flex rounded-full bg-[var(--color-muted)] px-2 py-1 text-xs font-medium">
            {mentoringLabel(profile.mentoringAvailable ? "available" : "not_available")}
          </p>
        </div>
        {session.account.id !== profile.accountId &&
        (session.account.role === "student" || session.account.role === "alumni") ? (
          <ConnectButton
            addresseeAccountId={profile.accountId}
            viewerId={session.account.id}
            connection={profile.connection}
          />
        ) : null}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="About">
          <p>{profile.shortBio || "No bio has been shared."}</p>
        </SectionCard>
        <SectionCard title="Highlights">
          <p>{profile.highlights || "No highlights have been shared."}</p>
        </SectionCard>
        <SectionCard title="Experience">
          <dl className="grid gap-2 text-sm">
            <div><dt className="type-help">Employer</dt><dd>{profile.currentEmployer || "Not listed"}</dd></div>
            <div><dt className="type-help">Job title</dt><dd>{profile.jobTitle || "Not listed"}</dd></div>
            <div><dt className="type-help">Job type</dt><dd>{jobTypeLabel(profile.jobType) || "Not listed"}</dd></div>
            <div><dt className="type-help">Industry</dt><dd>{industryLabel(profile.industry) || "Not listed"}</dd></div>
            <div><dt className="type-help">Location</dt><dd>{profile.location || "Not listed"}</dd></div>
          </dl>
        </SectionCard>
        <SectionCard title="Contact">
          {profile.email || profile.linkedinUrl ? (
            <div className="grid gap-2 text-sm">
              {profile.email ? <p>{profile.email}</p> : null}
              {profile.linkedinUrl ? (
                <a href={profile.linkedinUrl} className="text-[var(--color-link)] underline">{profile.linkedinUrl}</a>
              ) : null}
            </div>
          ) : (
            <p className="type-help">Email and LinkedIn are shown only to accepted connections when the graduate allows contact.</p>
          )}
        </SectionCard>
      </div>
      {profile.mentoringAvailable ? (
        <div className="mt-4">
          <Button href={`/directory?tab=mentorship`} variant="secondary">Request mentorship</Button>
        </div>
      ) : null}
    </RoleShell>
  )
}
