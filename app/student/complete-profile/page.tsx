import { requirePageRole } from "@/server/auth/page-guards"
import { getLiveSchoolConfig, getPublishedDocument } from "@/server/services/overlay"
import { getOwnProfile } from "@/server/services/profiles"
import { ProfileForm } from "@/ui/profile-form"
import { AvatarField } from "@/ui/avatar-field"
import { ProfileBanner } from "@/ui/profile-banner"
import { RoleShell } from "@/ui/role-shell"

export default async function StudentCompleteProfilePage() {
  const session = await requirePageRole(["student"])
  const school = await getLiveSchoolConfig()
  const document = await getPublishedDocument()
  const profile = await getOwnProfile(session.account)
  return (
    <RoleShell
      title={document.profile.completeTitle}
      description="Complete the details the centre needs before you apply."
    >
      <ProfileBanner title={document.profile.completeTitle} intro={document.profile.intro} />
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
