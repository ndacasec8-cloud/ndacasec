import { requirePagePermission } from "@/server/auth/page-guards"
import { listRecommendations } from "@/server/services/recommendations"
import { RecommendationList } from "@/ui/recommendation-list"
import { RoleShell } from "@/ui/role-shell"

export default async function RecommendationsPage() {
  const session = await requirePagePermission("opportunity.read_open")
  const rows = await listRecommendations(session.account)
  return (
    <RoleShell
      title="Recommended opportunities"
      description="Openings that match your profile."
    >
      <RecommendationList
        initialRows={rows.map((row) => ({
          opportunityId: row.opportunityId,
          title: row.title,
          reasons: (row.reasons as string[]) ?? [],
        }))}
      />
    </RoleShell>
  )
}
