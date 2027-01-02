import { requirePagePermission } from "@/server/auth/page-guards"
import { getDraftDocument, getPublishedDocument, listOverlayVersions } from "@/server/services/overlay"
import { contrastWarnings } from "@/server/customiser/validate"
import { CustomiserForm } from "@/ui/customiser-form"
import { RoleShell } from "@/ui/role-shell"

export default async function CustomiserPage() {
  await requirePagePermission("settings.write")
  const draft = await getDraftDocument()
  const published = await getPublishedDocument()
  const versions = await listOverlayVersions()
  return (
    <RoleShell
      title="School customiser"
      description="Brand colours, logo, and public copy for the portal."
    >
      <p className="mb-4 text-[var(--color-muted-foreground)]">
        Edit identity, theme, public content, navigation, and campus language. Save a draft, then publish to apply it on the next request.
      </p>
      <CustomiserForm
        initial={draft}
        publishedVersion={versions[0]?.version ?? 0}
        warnings={contrastWarnings(draft)}
        publishedName={published.identity.centreName}
      />
    </RoleShell>
  )
}
