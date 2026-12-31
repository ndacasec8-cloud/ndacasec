import { requirePageRole } from "@/server/auth/page-guards"
import { getSchoolConfig } from "@/server/config/school"
import { getOwnProfile } from "@/server/services/profiles"
import { ProfileForm } from "@/ui/profile-form"
import { RoleShell } from "@/ui/role-shell"

export default async function AlumniProfilePage() {
  const session = await requirePageRole(["alumni"])
  const school = getSchoolConfig()
  const profile = await getOwnProfile(session.account)
  return (
    <RoleShell title="Alumni profile">
      <ProfileForm
        role="alumni"
        departments={school.departments}
        levels={school.levels}
        initial={profile}
      />
    </RoleShell>
  )
}
