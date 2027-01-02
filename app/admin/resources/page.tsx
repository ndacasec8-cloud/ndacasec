import { requirePagePermission } from "@/server/auth/page-guards"
import { listAdminAnnouncements, listAdminEvents, listAdminResources } from "@/server/services/content"
import { ResourceAdminNav } from "@/ui/admin-section-nav"
import { AdminContentManager } from "@/ui/admin-content-manager"
import { RoleShell } from "@/ui/role-shell"

export default async function AdminResourcesPage() {
  const session = await requirePagePermission("content.manage")
  const [events, resources, announcements] = await Promise.all([
    listAdminEvents(session.account),
    listAdminResources(session.account),
    listAdminAnnouncements(session.account),
  ])
  return (
    <RoleShell
      title="Career resources"
      description="Guides, templates, and videos for students and graduates."
    >
      <ResourceAdminNav current="/admin/resources" />
      <AdminContentManager
        initialTab="Resources"
        initialEvents={events.map((row) => ({
          id: row.id,
          title: row.title,
          description: row.description,
          startsAt: row.startsAt.toISOString(),
          location: row.location,
          organiser: row.organiser,
          status: row.status,
        }))}
        initialResources={resources.map((row) => ({
          id: row.id,
          title: row.title,
          description: row.description,
          categorySlug: row.categorySlug,
          externalUrl: row.externalUrl,
          documentId: row.documentId,
          status: row.status,
        }))}
        initialAnnouncements={announcements.map((row) => ({
          id: row.id,
          title: row.title,
          body: row.body,
          audience: row.audience,
          status: row.status,
        }))}
      />
    </RoleShell>
  )
}
