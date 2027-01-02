import { requirePageRole } from "@/server/auth/page-guards"
import { getLiveSchoolConfig, getPublishedDocument } from "@/server/services/overlay"
import { getOwnProfile } from "@/server/services/profiles"
import { AlumniCareerForm } from "@/ui/alumni-career-form"
import { AvatarField } from "@/ui/avatar-field"
import { ProfileForm } from "@/ui/profile-form"
import { RoleShell } from "@/ui/role-shell"

export default async function AlumniProfilePage() {
  const session = await requirePageRole(["alumni"])
  const school = await getLiveSchoolConfig()
  const document = await getPublishedDocument()
  const profile = await getOwnProfile(session.account)
  return (
    <RoleShell
      title="Alumni profile"
      description="Your graduate profile, documents, and directory settings."
    >
      <AvatarField
        accountId={session.account.id}
        name={session.account.fullName}
        ready={session.account.avatarStatus === "ready"}
        version={session.account.avatarUpdatedAt?.getTime() ?? null}
      />
      <AlumniCareerForm initial={profile} />
      <ProfileForm
        role="alumni"
        departments={school.departments}
        levels={school.levels}
        copy={document.profile}
        initial={profile}
      />
    </RoleShell>
  )
}
