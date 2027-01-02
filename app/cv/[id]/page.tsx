import { notFound } from "next/navigation"
import { requirePagePermission } from "@/server/auth/page-guards"
import { getOwnCv } from "@/server/services/cvs"
import { CvEditor } from "@/ui/cv-editor"
import { RoleShell } from "@/ui/role-shell"

export default async function EditCvPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requirePagePermission("cv.self")
  const { id } = await params
  let cv: Awaited<ReturnType<typeof getOwnCv>>
  try {
    cv = await getOwnCv(session.account, id)
  } catch {
    notFound()
  }
  return (
    <RoleShell title={cv.title} description="Edit, preview, export, or mark this CV as the default.">
      <CvEditor cvId={cv.id} initialTitle={cv.title} initialTemplate={cv.template} initialSections={cv.sections} />
    </RoleShell>
  )
}
