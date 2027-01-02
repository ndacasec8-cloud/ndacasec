import { requirePagePermission } from "@/server/auth/page-guards"
import { listActiveOpportunityCategories } from "@/server/services/opportunities"
import { CentreListingForm } from "@/ui/centre-listing-form"
import { BackLink, PageIntro } from "@/ui/page-intro"
import { RoleShell } from "@/ui/role-shell"

export default async function NewCentreOpportunityPage() {
  await requirePagePermission("opportunities.manage")
  const categories = await listActiveOpportunityCategories()
  return (
    <RoleShell title="New centre opportunity">
      <BackLink href="/admin/opportunities">All opportunities</BackLink>
      <PageIntro>
        Publish an opening from the centre. It goes on the site straight away and stays open until the deadline.
      </PageIntro>
      {categories.length === 0 ? (
        <p className="text-sm text-gray-700">Add an opportunity type under Categories before you publish.</p>
      ) : (
        <CentreListingForm categories={categories.map((category) => ({ slug: category.slug, name: category.name }))} />
      )}
    </RoleShell>
  )
}
