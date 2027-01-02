import { requirePagePermission } from "@/server/auth/page-guards"
import { listAdminEvents, listAnnouncements, listPublicResources } from "@/server/services/content"
import { ResourceAdminNav } from "@/ui/admin-section-nav"
import { AdminContentManager } from "@/ui/admin-content-manager"
import { RoleShell } from "@/ui/role-shell"

export default async function AdminResourcesPage() {
  const session = await requirePagePermission("content.manage")
  const [events, resources, announcements] = await Promise.all([
    listAdminEvents(session.account),
    listPublicResources(),
    listAnnouncements(),
  ])
  return (
    <RoleShell title="Career resources">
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
