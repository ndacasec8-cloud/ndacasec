import { FileText } from "lucide-react"
import Link from "next/link"
import { listPublicResources, listPublishedPages } from "@/server/services/content"
import { PublicShell } from "@/ui/public-shell"
import { VideoCard } from "@/ui/video-card"

export default async function ResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; category?: string }>
}) {
  const params = await searchParams
  const tab = params.tab === "videos" || params.tab === "cv" ? params.tab : "documents"
  let rows: Awaited<ReturnType<typeof listPublicResources>> = []
  try {
    rows = await listPublicResources()
  } catch {
    return (
      <PublicShell banner={{ title: "Resources", crumb: "Resources" }}>
        <p className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-12 text-center text-[var(--color-muted-foreground)]">
          Resources are not available.
        </p>
      </PublicShell>
    )
  }
  const pages = (await listPublishedPages().catch(() => [])).filter((page) =>
    /career|guidance|cv/i.test(`${page.slug} ${page.title}`),
  )
  const filtered = rows.filter((row) => {
    if (params.category && row.categorySlug !== params.category) return false
    if (tab === "videos") return row.kind === "video"
    if (tab === "cv") return false
    return row.kind !== "video"
  })
  return (
    <PublicShell banner={{ title: "Resources", crumb: "Resources" }}>
      <p className="max-w-3xl text-lg text-[var(--color-muted-foreground)]">
        Guides, templates, and links that support CV writing, interviews, and career planning.
      </p>
      <nav className="ui-tabs mt-6" aria-label="Resource types">
        <Link href="/resources?tab=documents" className="ui-tab" aria-current={tab === "documents" ? "page" : undefined}>
          Documents
        </Link>
        <Link href="/resources?tab=videos" className="ui-tab" aria-current={tab === "videos" ? "page" : undefined}>
          Videos
        </Link>
        <Link href="/resources?tab=cv" className="ui-tab" aria-current={tab === "cv" ? "page" : undefined}>
          CV templates
        </Link>
      </nav>
      {tab === "cv" ? (
        <p className="mt-8">
          Build a CV in the portal.{" "}
          <Link href="/cv" className="font-semibold text-[var(--color-link)] underline">
            Open the CV builder
          </Link>
        </p>
      ) : (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {filtered.length === 0 ? (
            <p className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-12 text-center text-[var(--color-muted-foreground)] md:col-span-2">
              No resources are published yet.
            </p>
          ) : (
            filtered.map((row) =>
              row.kind === "video" && row.externalUrl ? (
                <VideoCard
                  key={row.id}
                  title={row.title}
                  description={row.description}
                  url={row.externalUrl}
                  thumbnailUrl={row.thumbnailUrl}
                  duration={row.duration}
                  speaker={row.speaker}
                />
              ) : (
                <article key={row.id} className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 shadow-sm">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                    <FileText size={22} aria-hidden="true" />
                  </div>
                  <h2 className="text-xl font-bold">{row.title}</h2>
                  <p className="mt-2 text-[var(--color-muted-foreground)]">{row.description}</p>
                  <div className="mt-4 flex flex-wrap gap-4">
                    {row.documentId ? (
                      <a className="inline-flex min-h-11 items-center font-semibold text-[var(--color-primary)]" href={`/api/resources/${row.id}/file`}>
                        Download file
                      </a>
                    ) : null}
                    {row.externalUrl ? (
                      <a className="inline-flex min-h-11 items-center font-semibold text-[var(--color-primary)]" href={row.externalUrl}>
                        Open resource
                      </a>
                    ) : null}
                  </div>
                </article>
              ),
            )
          )}
        </div>
      )}
      {pages.length > 0 ? (
        <section className="mt-10">
          <h2 className="text-2xl font-semibold">Career guidance</h2>
          <ul className="mt-4 space-y-2">
            {pages.map((page) => (
              <li key={page.slug}>
                <Link href={`/pages/${page.slug}`} className="font-medium text-[var(--color-link)] underline">
                  {page.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </PublicShell>
  )
}
