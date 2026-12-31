import { requirePagePermission } from "@/server/auth/page-guards"
import { getOverlayPayload } from "@/server/services/overlay"
import { RoleShell } from "@/ui/role-shell"

export default async function CustomiserPage() {
  await requirePagePermission("settings.write")
  const overlay = await getOverlayPayload()
  return (
    <RoleShell title="School customiser">
      <p>Brand, modules, and copy can be changed without a code change.</p>
      <pre className="mt-4 overflow-x-auto rounded-[var(--radius)] border border-[var(--color-border)] p-4">
        {JSON.stringify(overlay, null, 2)}
      </pre>
    </RoleShell>
  )
}
