import { FileText } from "lucide-react"
import Link from "next/link"
import { requirePagePermission } from "@/server/auth/page-guards"
import { listOwnCvs } from "@/server/services/cvs"
import { Button } from "@/ui/button"
import { EmptyState } from "@/ui/empty-state"
import { formatDateTime } from "@/ui/format"
import { RoleShell } from "@/ui/role-shell"
import { Table } from "@/ui/table"

export default async function CvBuilderPage() {
  const session = await requirePagePermission("cv.self")
  const rows = await listOwnCvs(session.account)
  return (
    <RoleShell
      title="CV builder"
      description="Create, preview, and export CVs for applications and clinic review."
      actions={<Button href="/cv/new">Create a CV</Button>}
    >
      {rows.length === 0 ? (
        <EmptyState
          icon={<FileText size={28} aria-hidden="true" />}
          title="No CVs yet"
          action={<Button href="/cv/new">Create your first CV</Button>}
        >
          Choose a template, add your details, and export a private PDF.
        </EmptyState>
      ) : (
        <Table headers={["Title", "Template", "Default", "Updated", ""]}>
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-[var(--color-border)]">
              <td className="px-3 py-3">
                <Link href={`/cv/${row.id}`} className="font-medium underline">
                  {row.title}
                </Link>
              </td>
              <td className="px-3 py-3">{row.template}</td>
              <td className="px-3 py-3">{row.isDefault ? "Yes" : "No"}</td>
              <td className="px-3 py-3">{formatDateTime(row.updatedAt)}</td>
              <td className="px-3 py-3">
                <Button href={`/cv/${row.id}`} variant="secondary">
                  Open
                </Button>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </RoleShell>
  )
}
