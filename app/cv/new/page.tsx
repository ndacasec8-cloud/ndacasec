import { requirePagePermission } from "@/server/auth/page-guards"
import { CvEditor } from "@/ui/cv-editor"
import { RoleShell } from "@/ui/role-shell"

export default async function NewCvPage() {
  await requirePagePermission("cv.self")
  return (
    <RoleShell title="Create a CV" description="Choose a template and add your details.">
      <CvEditor />
    </RoleShell>
  )
}
