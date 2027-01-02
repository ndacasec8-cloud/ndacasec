import { requirePageRole } from "@/server/auth/page-guards"
import { getLiveSchoolConfig, getPublishedDocument } from "@/server/services/overlay"
import { getOwnProfile } from "@/server/services/profiles"
import { AvatarField } from "@/ui/avatar-field"
import { ProfileForm } from "@/ui/profile-form"
import { RoleShell } from "@/ui/role-shell"

export default async function StudentProfilePage() {
  const session = await requirePageRole(["student"])
  const school = await getLiveSchoolConfig()
  const document = await getPublishedDocument()
  const profile = await getOwnProfile(session.account)
  return (
    <RoleShell
      title="Student profile"
      description="Your student profile, documents, and readiness."
    >
      <AvatarField
        accountId={session.account.id}
        name={session.account.fullName}
        ready={session.account.avatarStatus === "ready"}
        version={session.account.avatarUpdatedAt?.getTime() ?? null}
      />
      <ProfileForm
        role="student"
        faculties={school.faculties}
        departments={school.departments}
        levels={school.levels}
        copy={document.profile}
        initial={profile}
      />
    </RoleShell>
  )
}
