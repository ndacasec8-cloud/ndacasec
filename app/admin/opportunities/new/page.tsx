import { requirePagePermission } from "@/server/auth/page-guards"
import { listActiveOpportunityCategories } from "@/server/services/opportunities"
import { getLiveSchoolConfig } from "@/server/services/overlay"
import { CentreListingForm } from "@/ui/centre-listing-form"
import { BackLink } from "@/ui/page-intro"
import { RoleShell } from "@/ui/role-shell"

export default async function NewCentreOpportunityPage() {
  await requirePagePermission("opportunities.manage")
  const [categories, school] = await Promise.all([listActiveOpportunityCategories(), getLiveSchoolConfig()])
  return (
    <RoleShell
      title="New centre opportunity"
      description="Publish an opening from the centre. It goes on the site straight away and stays open until the deadline."
    >
      <BackLink href="/admin/opportunities">All opportunities</BackLink>
      {categories.length === 0 ? (
        <p className="type-help">Add an opportunity type under Categories before you publish.</p>
      ) : (
        <CentreListingForm
          categories={categories.map((category) => ({ slug: category.slug, name: category.name }))}
          faculties={school.faculties}
        />
      )}
    </RoleShell>
  )
}
