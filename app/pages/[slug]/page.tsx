import { notFound } from "next/navigation"
import { getPublishedPage } from "@/server/services/content"
import { Markdown } from "@/ui/markdown"
import { PublicShell } from "@/ui/public-shell"

export const generateMetadata = async ({ params }: { params: Promise<{ slug: string }> }) => {
  const { slug } = await params
  const page = await getPublishedPage(slug)
  return { title: page?.title ?? "Page" }
}

export default async function CmsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = await getPublishedPage(slug)
  if (!page) notFound()
  return (
    <PublicShell banner={{ title: page.title, crumb: page.title }}>
      <Markdown source={page.body} />
    </PublicShell>
  )
}
