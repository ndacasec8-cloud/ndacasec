import { requirePagePermission } from "@/server/auth/page-guards"
import { listAdminStories } from "@/server/services/stories"
import { AnnouncementAdminNav } from "@/ui/admin-section-nav"
import { AdminStoriesManager } from "@/ui/admin-stories-manager"
import { RoleShell } from "@/ui/role-shell"

export default async function AdminStoriesPage() {
  const session = await requirePagePermission("content.manage")
  const stories = await listAdminStories(session.account)
  return (
    <RoleShell
      title="Success stories"
      description="Quotes shown on the Alumni Connect page when they are published with consent."
    >
      <AnnouncementAdminNav current="/admin/stories" />
      <AdminStoriesManager
        initialStories={stories.map((row) => ({
          id: row.id,
          quote: row.quote,
          attribution: row.attribution,
          consent: row.consent,
          status: row.status,
        }))}
      />
    </RoleShell>
  )
}
